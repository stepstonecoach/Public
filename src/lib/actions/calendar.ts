"use server";

import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isSunday, normalizeDate } from "@/lib/calendar";
import { addDays, isValidDate } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const oneLine = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);

const refresh = (date?: string) => {
  revalidatePath("/admin/calendar");
  if (date) revalidatePath(`/admin/calendar/${date}`);
};

/* ---------- 주요 일정 ---------- */

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const readTime = (fd: FormData) => {
  const t = str(fd, "start_time").slice(0, 5);
  return TIME_RE.test(t) ? t : null;
};
const readPlace = (fd: FormData) => oneLine(str(fd, "place"), 40) || null;

/**
 * 행사·모임 추가 — 아무 날짜나 가능
 * repeat=weekly 이면 repeat_until 까지 매주 같은 요일에 넣음 (최대 60번)
 */
export async function addEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const date = str(formData, "event_date");
  const title = oneLine(str(formData, "title"), 60);
  if (!isValidDate(date)) return { ok: false, message: "날짜를 골라 주세요." };
  if (!title) return { ok: false, message: "행사·모임 이름을 적어 주세요." };
  const start_time = readTime(formData);
  const place = readPlace(formData);

  const dates = [date];
  if (str(formData, "repeat") === "weekly") {
    const until = str(formData, "repeat_until");
    if (!isValidDate(until) || until <= date) return { ok: false, message: "매주 반복할 마지막 날짜를 시작일 뒤로 골라 주세요." };
    for (let d = addDays(date, 7); d <= until && dates.length < 60; d = addDays(d, 7)) dates.push(d);
  }

  const { data: existing } = await supabase.from("calendar_events").select("event_date").in("event_date", dates);
  const countBy = new Map<string, number>();
  for (const r of (existing ?? []) as { event_date: string }[]) countBy.set(r.event_date, (countBy.get(r.event_date) ?? 0) + 1);

  const rows = dates.map((d) => ({ event_date: d, title, start_time, place, sort_order: (countBy.get(d) ?? 0) + 1 }));
  const { error } = await supabase.from("calendar_events").insert(rows);
  if (error) return { ok: false, message: `추가하지 못했습니다: ${error.message}` };
  refresh(date);
  return {
    ok: true,
    message: dates.length > 1 ? `'${title}'을(를) ${dates.length}주 동안 매주 추가했습니다 (${dates[0]} ~ ${dates[dates.length - 1]}).` : `'${title}' 일정을 추가했습니다.`,
  };
}

export async function updateEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  const title = oneLine(str(formData, "title"), 60);
  if (!id || !title) return { ok: false, message: "행사·모임 이름을 적어 주세요." };
  const { error } = await supabase
    .from("calendar_events")
    .update({ title, start_time: readTime(formData), place: readPlace(formData) })
    .eq("id", id);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  refresh(str(formData, "event_date"));
  return { ok: true, message: "저장했습니다." };
}

export async function deleteEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) return { ok: false, message: `삭제하지 못했습니다: ${error.message}` };
  refresh(str(formData, "event_date"));
  return { ok: true, message: "삭제했습니다." };
}

/* ---------- 주일 대표기도자 · 봉사 담당자 ---------- */

export async function saveDuty(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const date = str(formData, "duty_date");
  if (!isValidDate(date) || !isSunday(date)) return { ok: false, message: "주일 날짜만 입력할 수 있습니다." };
  const prayer = oneLine(str(formData, "prayer_leader"), 40);
  const servers = str(formData, "servers").slice(0, 300);

  const { error } =
    prayer || servers
      ? await supabase.from("sunday_duties").upsert({ duty_date: date, prayer_leader: prayer || null, servers: servers || null })
      : await supabase.from("sunday_duties").delete().eq("duty_date", date);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  refresh(date);
  return { ok: true, message: prayer || servers ? "저장했습니다." : "비워서 저장해 이 주일의 담당자를 지웠습니다." };
}

/**
 * 엑셀 일괄 업데이트 — 다운로드한 양식(날짜 | 요일 | 대표기도자 | 봉사 담당자)을 고쳐서 올림
 * 두 칸을 모두 비운 주일은 담당자를 지움. 주일이 아닌 날짜는 건너뜀.
 */
export async function importDuties(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "엑셀 파일을 골라 주세요." };
  if (file.size > 900 * 1024) return { ok: false, message: "파일이 너무 큽니다. 양식 파일(1MB 미만)로 올려 주세요." };
  if (!/\.xlsx$/i.test(file.name)) return { ok: false, message: "다운로드한 양식(.xlsx)으로 올려 주세요. (.xls·.csv는 안 됩니다)" };

  const wb = new ExcelJS.Workbook();
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await wb.xlsx.load(Buffer.from(await file.arrayBuffer()) as any);
  } catch {
    return { ok: false, message: "엑셀 파일을 읽지 못했습니다. 양식 파일을 다시 받아 수정해 주세요." };
  }
  const ws = wb.worksheets[0];
  if (!ws) return { ok: false, message: "시트가 비어 있습니다." };

  // 제목 줄 찾기 (앞 10줄 안에서 '날짜' 칸)
  let headerRow = 0;
  const col = { date: 0, prayer: 0, servers: 0 };
  for (let r = 1; r <= Math.min(10, ws.rowCount) && !headerRow; r++) {
    ws.getRow(r).eachCell((cell, c) => {
      const t = cell.text.replace(/\s/g, "");
      if (t === "날짜") col.date = c;
      else if (t.includes("대표기도")) col.prayer = c;
      else if (t.includes("봉사")) col.servers = c;
    });
    if (col.date && (col.prayer || col.servers)) headerRow = r;
  }
  if (!headerRow) return { ok: false, message: "'날짜', '대표기도자', '봉사 담당자' 제목 줄을 찾지 못했습니다. 양식을 다시 받아 주세요." };

  const upserts: { duty_date: string; prayer_leader: string | null; servers: string | null }[] = [];
  const clears: string[] = [];
  const skipped: number[] = [];
  const seen = new Set<string>();

  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const dateCell = row.getCell(col.date);
    const prayer = col.prayer ? oneLine(row.getCell(col.prayer).text, 40) : "";
    const servers = col.servers ? row.getCell(col.servers).text.trim().slice(0, 300) : "";
    const rawDate = dateCell.value;
    if ((rawDate === null || rawDate === undefined || dateCell.text.trim() === "") && !prayer && !servers) continue;

    const date = normalizeDate(rawDate instanceof Date || typeof rawDate === "number" ? rawDate : dateCell.text);
    if (!date || !isValidDate(date) || !isSunday(date) || seen.has(date)) {
      skipped.push(r);
      continue;
    }
    seen.add(date);
    if (prayer || servers) upserts.push({ duty_date: date, prayer_leader: prayer || null, servers: servers || null });
    else clears.push(date);
  }

  if (upserts.length === 0 && clears.length === 0) {
    return { ok: false, message: `반영할 주일이 없습니다.${skipped.length ? ` 날짜를 읽지 못했거나 주일이 아닌 줄: ${skipped.join(", ")}번` : ""}` };
  }

  if (upserts.length) {
    const { error } = await supabase.from("sunday_duties").upsert(upserts, { onConflict: "duty_date" });
    if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  }
  if (clears.length) {
    const { error } = await supabase.from("sunday_duties").delete().in("duty_date", clears);
    if (error) return { ok: false, message: `일부를 지우지 못했습니다: ${error.message}` };
  }

  refresh();
  const parts = [`주일 ${upserts.length}개를 반영했습니다`];
  if (clears.length) parts.push(`빈칸인 ${clears.length}개 주일은 담당자를 지웠습니다`);
  if (skipped.length) parts.push(`날짜를 읽지 못했거나 주일이 아니어서 건너뛴 줄: ${skipped.join(", ")}번`);
  return { ok: skipped.length === 0, message: `${parts.join(". ")}.` };
}
