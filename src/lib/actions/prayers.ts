"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isValidDate } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** 그 날짜가 속한 주의 월요일 */
function mondayOf(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  const dow = (t.getUTCDay() + 6) % 7; // 월=0
  t.setUTCDate(t.getUTCDate() - dow);
  return t.toISOString().slice(0, 10);
}

/** 관리자 중보기도제목 저장 (주별 하나, 같은 주가 있으면 덮어씀) */
export async function savePrayerTopic(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const date = str(fd, "date");
  if (!isValidDate(date)) return { ok: false, message: "날짜를 골라 주세요." };
  const items = str(fd, "items")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*\d+\s*[.)]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 30);
  if (!items.length) return { ok: false, message: "기도제목을 한 줄에 하나씩 적어 주세요." };
  const video = str(fd, "video_id").match(/(?:v=|youtu\.be\/|^)([\w-]{11})(?:\b|$)/)?.[1] ?? null;
  const row = { week_start: mondayOf(date), period: str(fd, "period").slice(0, 40), items, video_id: video, updated_at: new Date().toISOString() };
  const old = str(fd, "old_week");
  if (old && old !== row.week_start) await supabase.from("prayer_topics").delete().eq("week_start", old);
  const { error } = await supabase.from("prayer_topics").upsert(row);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  revalidatePath("/news/prayers");
  redirect("/admin/news/prayers?saved=1");
}

export async function deletePrayerTopic(fd: FormData) {
  const { supabase } = await requireAdmin();
  const week = str(fd, "week_start");
  if (isValidDate(week)) await supabase.from("prayer_topics").delete().eq("week_start", week);
  revalidatePath("/news/prayers");
  redirect("/admin/news/prayers?saved=deleted");
}
