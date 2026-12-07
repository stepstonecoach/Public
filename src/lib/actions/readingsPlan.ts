"use server";

import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { normalizeDate } from "@/lib/calendar";
import { isValidDate } from "@/lib/meditations";
import { normalizeReference } from "@/lib/readingOcr";
import type { ActionState } from "@/lib/types";

/**
 * 묵상 계획표(스크린샷 인식 결과) 저장 — 본문 범위만 넣고, 이미 입력한 본문 내용·해설은 그대로
 * rows: [{date: "2027-01-01", reference: "창세기 1:1-13"}]
 */
export async function savePlan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  let rows: { date: string; reference: string }[] = [];
  try {
    rows = JSON.parse(String(formData.get("rows") ?? "[]"));
  } catch {
    return { ok: false, message: "인식 결과를 읽지 못했습니다." };
  }
  const now = new Date().toISOString();
  const clean = rows
    .map((r) => ({ reading_date: String(r.date), reference: normalizeReference(String(r.reference ?? "")).slice(0, 100), updated_at: now }))
    .filter((r) => isValidDate(r.reading_date) && r.reference);
  if (!clean.length) return { ok: false, message: "저장할 날짜가 없습니다." };

  const { error } = await supabase.from("daily_readings").upsert(clean, { onConflict: "reading_date" });
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  revalidatePath("/admin/readings");
  const first = clean[0].reading_date;
  const last = clean[clean.length - 1].reading_date;
  return { ok: true, message: `${clean.length}일의 본문 범위를 저장했습니다 (${first} ~ ${last}).` };
}

/**
 * 한 달치 엑셀(날짜 | 요일 | 본문 범위 | 본문 제목 | 본문 내용 | 본문 해설) 일괄 입력
 * 빈 칸은 '그대로 둠' — 지우려면 날짜 화면에서 직접 지움
 */
export async function importReadingsExcel(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "엑셀 파일을 골라 주세요." };
  if (file.size > 900 * 1024) return { ok: false, message: "파일이 너무 큽니다. 한 달씩 나눠 올려 주세요 (1MB 미만)." };
  if (!/\.xlsx$/i.test(file.name)) return { ok: false, message: "내려받은 양식(.xlsx)으로 올려 주세요." };

  const wb = new ExcelJS.Workbook();
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await wb.xlsx.load(Buffer.from(await file.arrayBuffer()) as any);
  } catch {
    return { ok: false, message: "엑셀 파일을 읽지 못했습니다. 양식을 다시 받아 작성해 주세요." };
  }
  const ws = wb.worksheets[0];
  if (!ws) return { ok: false, message: "시트가 비어 있습니다." };

  // 제목 줄 찾기
  const col = { date: 0, ref: 0, title: 0, text: 0, comment: 0 };
  let headerRow = 0;
  for (let r = 1; r <= Math.min(10, ws.rowCount) && !headerRow; r++) {
    ws.getRow(r).eachCell((cell, c) => {
      const t = cell.text.replace(/\s/g, "");
      if (t === "날짜") col.date = c;
      else if (t.includes("본문범위")) col.ref = c;
      else if (t.includes("본문제목")) col.title = c;
      else if (t.includes("본문내용")) col.text = c;
      else if (t.includes("해설")) col.comment = c;
    });
    if (col.date && (col.ref || col.text || col.comment)) headerRow = r;
  }
  if (!headerRow) return { ok: false, message: "'날짜', '본문 범위', '본문 내용', '본문 해설' 제목 줄을 찾지 못했습니다. 양식을 다시 받아 주세요." };

  const readings: Record<string, string>[] = [];
  const comments: { reading_date: string; body: string; author_id: string; updated_at: string }[] = [];
  const skipped: number[] = [];
  const now = new Date().toISOString();
  const cellText = (row: ExcelJS.Row, c: number) => (c ? row.getCell(c).text.replace(/\r\n/g, "\n").trim() : "");

  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const ref = cellText(row, col.ref);
    const title = cellText(row, col.title);
    const text = cellText(row, col.text);
    const comment = cellText(row, col.comment);
    const dateCell = row.getCell(col.date);
    if (!dateCell.text.trim() && !ref && !title && !text && !comment) continue;
    const raw = dateCell.value;
    const date = normalizeDate(raw instanceof Date || typeof raw === "number" ? raw : dateCell.text);
    if (!date || !isValidDate(date)) {
      skipped.push(r);
      continue;
    }
    const rec: Record<string, string> = { reading_date: date, updated_at: now };
    if (ref) rec.reference = normalizeReference(ref).slice(0, 100);
    if (title) rec.title = title.slice(0, 200);
    if (text) rec.scripture = text.slice(0, 20000);
    if (Object.keys(rec).length > 2) readings.push(rec);
    if (comment) comments.push({ reading_date: date, body: comment.slice(0, 20000), author_id: user.id, updated_at: now });
  }

  if (!readings.length && !comments.length) {
    return { ok: false, message: `반영할 내용이 없습니다.${skipped.length ? ` 날짜를 읽지 못한 줄: ${skipped.join(", ")}번` : ""}` };
  }

  // 본문: 한 줄마다 있는 칸만 바꿈 (빈 칸은 그대로)
  for (const rec of readings) {
    const { error } = await supabase.from("daily_readings").upsert(rec, { onConflict: "reading_date" });
    if (error) return { ok: false, message: `${rec.reading_date} 저장 중 오류: ${error.message}` };
  }
  if (comments.length) {
    const { error } = await supabase.from("commentaries").upsert(comments, { onConflict: "reading_date" });
    if (error) return { ok: false, message: `해설 저장 중 오류: ${error.message}` };
  }

  revalidatePath("/admin/readings");
  const parts = [`본문 ${readings.length}일`, `해설 ${comments.length}일을 반영했습니다`];
  if (skipped.length) parts.push(`날짜를 읽지 못해 건너뛴 줄: ${skipped.join(", ")}번`);
  return { ok: skipped.length === 0, message: `${parts.join(", ")}.` };
}
