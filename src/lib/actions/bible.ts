"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { BIBLE_BOOKS, formatPassage, parseReference } from "@/lib/bibleText";
import { isValidDate } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";

const BOOKS = new Set(BIBLE_BOOKS.map((b) => b[0]));

/** 화면에서 읽은 개역개정 절 묶음 저장 (한 번에 1,000절까지) */
export async function saveBibleVerses(
  verses: { book: string; chapter: number; verse: number; to?: number; text: string }[],
): Promise<{ ok: boolean; saved: number; message?: string }> {
  const { supabase } = await requireAdmin();
  const rows = (Array.isArray(verses) ? verses : [])
    .slice(0, 1000)
    .filter((v) => BOOKS.has(v.book) && v.chapter > 0 && v.chapter < 200 && v.verse > 0 && v.verse < 200 && typeof v.text === "string" && v.text)
    .map((v) => ({ book: v.book, chapter: v.chapter, verse: v.verse, verse_to: v.to ?? null, text: v.text.slice(0, 2000) }));
  if (!rows.length) return { ok: true, saved: 0 };
  const { error } = await supabase.from("bible_verses").upsert(rows, { onConflict: "book,chapter,verse" });
  if (error) return { ok: false, saved: 0, message: error.message };
  return { ok: true, saved: rows.length };
}

/** 등록된 개역개정 절 수 (책 수) */
export async function bibleStatus(): Promise<{ verses: number; books: number }> {
  const { supabase } = await requireAdmin();
  const { count } = await supabase.from("bible_verses").select("book", { count: "exact", head: true });
  const { data } = await supabase.from("bible_verses").select("book").eq("chapter", 1).eq("verse", 1);
  return { verses: count ?? 0, books: (data ?? []).length };
}

/**
 * 기간 안의 날짜마다 본문 범위대로 '본문 내용'을 채움
 * overwrite 가 아니면 이미 본문이 있는 날은 그대로 둠
 */
export async function fillScripture(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  const overwrite = formData.get("overwrite") === "on";
  if (!isValidDate(from) || !isValidDate(to) || to < from) return { ok: false, message: "기간을 확인해 주세요." };

  const { data: readings, error } = await supabase
    .from("daily_readings")
    .select("reading_date, reference, scripture")
    .gte("reading_date", from)
    .lte("reading_date", to)
    .order("reading_date");
  if (error) return { ok: false, message: error.message };

  type R = { reading_date: string; reference: string; scripture: string | null };
  const targets = ((readings ?? []) as R[]).filter((r) => r.reference && (overwrite || !r.scripture?.trim()));
  if (!targets.length) return { ok: true, message: "채울 날짜가 없습니다. (본문 범위가 없거나 이미 본문이 들어 있습니다)" };

  // 책별로 필요한 장만 한꺼번에 가져옴
  const wanted = new Map<string, { min: number; max: number }>();
  const parsed = targets.map((r) => ({ r, p: parseReference(r.reference) }));
  for (const { p } of parsed) {
    if (!p) continue;
    const w = wanted.get(p.book) ?? { min: p.from[0], max: p.to[0] };
    wanted.set(p.book, { min: Math.min(w.min, p.from[0]), max: Math.max(w.max, p.to[0]) });
  }
  type V = { book: string; chapter: number; verse: number; verse_to: number | null; text: string };
  const verses = new Map<string, V[]>();
  for (const [book, { min, max }] of wanted) {
    const list: V[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data } = await supabase
        .from("bible_verses")
        .select("book, chapter, verse, verse_to, text")
        .eq("book", book)
        .gte("chapter", min)
        .lte("chapter", max)
        .order("chapter")
        .order("verse")
        .range(offset, offset + 999);
      list.push(...((data ?? []) as V[]));
      if (!data || data.length < 1000) break;
    }
    verses.set(book, list);
  }

  const now = new Date().toISOString();
  const updates: { reading_date: string; reference: string; scripture: string; updated_at: string }[] = [];
  const failed: string[] = [];
  for (const { r, p } of parsed) {
    if (!p) {
      failed.push(`${r.reading_date.slice(5)} ${r.reference}`);
      continue;
    }
    const sel = (verses.get(p.book) ?? []).filter((v) => {
      const end = v.verse_to ?? v.verse;
      const afterStart = v.chapter > p.from[0] || (v.chapter === p.from[0] && end >= p.from[1]);
      const beforeEnd = v.chapter < p.to[0] || (v.chapter === p.to[0] && v.verse <= p.to[1]);
      return afterStart && beforeEnd;
    });
    if (!sel.length) {
      failed.push(`${r.reading_date.slice(5)} ${r.reference}`);
      continue;
    }
    updates.push({
      reading_date: r.reading_date,
      reference: r.reference,
      scripture: formatPassage(sel.map((v) => ({ chapter: v.chapter, verse: v.verse, to: v.verse_to, text: v.text }))),
      updated_at: now,
    });
  }

  for (let i = 0; i < updates.length; i += 100) {
    const { error: e } = await supabase.from("daily_readings").upsert(updates.slice(i, i + 100), { onConflict: "reading_date" });
    if (e) return { ok: false, message: `저장 중 오류: ${e.message}` };
  }
  revalidatePath("/admin/readings");
  const msg = `${updates.length}일의 본문 내용을 채웠습니다.`;
  return failed.length
    ? { ok: false, message: `${msg} 본문 범위를 읽지 못한 날: ${failed.slice(0, 10).join(", ")}${failed.length > 10 ? ` 외 ${failed.length - 10}일` : ""}` }
    : { ok: true, message: msg };
}
