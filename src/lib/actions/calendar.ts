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

/** 엑셀 시간 칸 → "HH:MM" (못 읽으면 null). 14:00 · 14:00:00 · 오후 2시 · 오후 2:30 · 엑셀 시간 값 */
function parseTimeCell(value: unknown, text: string): string | null {
  const fmt = (h: number, m: number) => (h >= 0 && h < 24 && m >= 0 && m < 60 ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` : null);
  if (value instanceof Date && !Number.isNaN(value.getTime())) return fmt(value.getUTCHours(), value.getUTCMinutes());
  if (typeof value === "number" && value >= 0 && value < 1) {
    const mins = Math.round(value * 1440);
    return fmt(Math.floor(mins / 60), mins % 60);
  }
  const t = text.trim();
  if (!t) return null;
  const m = t.match(/^(오전|오후|AM|PM|am|pm)?\s*(\d{1,2})\s*(?:[:시]\s*(\d{1,2})?\s*분?(?::\d{1,2})?)?\s*(오전|오후|AM|PM|am|pm)?$/);
  if (!m) return null;
  let h = Number(m[2]);
  const min = Number(m[3] ?? 0);
  const ampm = (m[1] ?? m[4] ?? "").toLowerCase();
  if ((ampm === "오후" || ampm === "pm") && h < 12) h += 12;
  if ((ampm === "오전" || ampm === "am") && h === 12) h = 0;
  return fmt(h, min);
}

/**
 * 달력 일괄 업데이트 — 다운로드한 양식(날짜 | 요일 | 시간 | 행사·모임 | 장소 | 대표기도자 | 봉사 담당자)
 * - 파일에 있는 날짜의 행사·모임은 파일 내용으로 통째로 바뀜 (한 날짜에 여러 줄 = 여러 일정, 이름을 비우면 그 날 일정 없음)
 * - 주일: 대표기도자·봉사 담당자 저장 (두 칸 모두 비우면 지움)
 * - 파일에 없는 날짜는 그대로
 */
export async function importCalendar(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "엑셀 파일을 골라 주세요." };
  if (file.size > 900 * 1024) return { ok: false, message: "파일이 너무 큽니다. 기간을 나눠 올려 주세요 (1MB 미만)." };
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

  // 제목 줄 찾기 (앞 10줄 안)
  let headerRow = 0;
  const col = { date: 0, time: 0, title: 0, place: 0, prayer: 0, servers: 0 };
  for (let r = 1; r <= Math.min(10, ws.rowCount) && !headerRow; r++) {
    ws.getRow(r).eachCell((cell, c) => {
      const t = cell.text.replace(/\s/g, "");
      if (t === "날짜") col.date = c;
      else if (t === "시간") col.time = c;
      else if (t.includes("행사") || t.includes("모임") || t === "일정") col.title = c;
      else if (t === "장소") col.place = c;
      else if (t.includes("대표기도")) col.prayer = c;
      else if (t.includes("봉사")) col.servers = c;
    });
    if (col.date && (col.title || col.prayer || col.servers)) headerRow = r;
  }
  if (!headerRow) return { ok: false, message: "'날짜', '행사·모임' 제목 줄을 찾지 못했습니다. 양식을 다시 받아 주세요." };

  type Ev = { event_date: string; title: string; start_time: string | null; place: string | null; sort_order: number };
  const dates = new Set<string>();
  const events: Ev[] = [];
  const duty = new Map<string, { prayer: string; servers: string }>();
  const skipped: number[] = [];
  const badTime: number[] = [];
  const dutyNotSunday = new Set<string>();
  const text = (row: ExcelJS.Row, c: number) => (c ? row.getCell(c).text.trim() : "");

  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const dateCell = row.getCell(col.date);
    const title = oneLine(text(row, col.title), 60);
    const place = oneLine(text(row, col.place), 40);
    const prayer = oneLine(text(row, col.prayer), 40);
    const servers = text(row, col.servers).slice(0, 300);
    const timeText = text(row, col.time);
    if (!dateCell.text.trim() && !title && !prayer && !servers) continue;

    const raw = dateCell.value;
    const date = normalizeDate(raw instanceof Date || typeof raw === "number" ? raw : dateCell.text);
    if (!date || !isValidDate(date)) {
      skipped.push(r);
      continue;
    }
    dates.add(date);

    if (title) {
      const start_time = col.time ? parseTimeCell(row.getCell(col.time).value, timeText) : null;
      if (timeText && !start_time) badTime.push(r);
      events.push({ event_date: date, title, start_time, place: place || null, sort_order: events.filter((e) => e.event_date === date).length + 1 });
    }

    if (isSunday(date)) {
      const d = duty.get(date) ?? { prayer: "", servers: "" };
      duty.set(date, { prayer: d.prayer || prayer, servers: d.servers || servers });
    } else if (prayer || servers) {
      dutyNotSunday.add(date);
    }
  }

  if (dates.size === 0) {
    return { ok: false, message: `반영할 날짜가 없습니다.${skipped.length ? ` 날짜를 읽지 못한 줄: ${skipped.join(", ")}번` : ""}` };
  }

  const dateList = [...dates];
  // 1) 파일에 있는 날짜의 행사·모임을 파일 내용으로 바꿈
  for (let i = 0; i < dateList.length; i += 200) {
    const { error } = await supabase.from("calendar_events").delete().in("event_date", dateList.slice(i, i + 200));
    if (error) return { ok: false, message: `기존 일정을 정리하지 못했습니다: ${error.message}` };
  }
  if (events.length) {
    const { error } = await supabase.from("calendar_events").insert(events);
    if (error) return { ok: false, message: `행사·모임을 저장하지 못했습니다: ${error.message}` };
  }

  // 2) 주일 섬김
  const upserts = [...duty].filter(([, d]) => d.prayer || d.servers).map(([duty_date, d]) => ({ duty_date, prayer_leader: d.prayer || null, servers: d.servers || null }));
  const clears = [...duty].filter(([, d]) => !d.prayer && !d.servers).map(([date]) => date);
  if (upserts.length) {
    const { error } = await supabase.from("sunday_duties").upsert(upserts, { onConflict: "duty_date" });
    if (error) return { ok: false, message: `주일 담당자를 저장하지 못했습니다: ${error.message}` };
  }
  if (clears.length) {
    const { error } = await supabase.from("sunday_duties").delete().in("duty_date", clears);
    if (error) return { ok: false, message: `주일 담당자를 지우지 못했습니다: ${error.message}` };
  }

  refresh();
  revalidatePath("/");
  const sorted = dateList.sort();
  const parts = [`${sorted[0]} ~ ${sorted[sorted.length - 1]} (${dates.size}일)을 반영했습니다: 행사·모임 ${events.length}개, 주일 담당자 ${upserts.length}주`];
  if (skipped.length) parts.push(`날짜를 읽지 못해 건너뛴 줄: ${skipped.join(", ")}번`);
  if (badTime.length) parts.push(`시간을 읽지 못해 시간 없이 넣은 줄: ${badTime.join(", ")}번 (예: 14:00 또는 오후 2시)`);
  if (dutyNotSunday.size) parts.push(`주일이 아닌 날의 대표기도자·봉사 담당자는 넣지 않았습니다 (${[...dutyNotSunday].sort().join(", ")})`);
  return { ok: skipped.length === 0 && badTime.length === 0, message: `${parts.join(". ")}.` };
}
