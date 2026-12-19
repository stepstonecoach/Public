"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isValidDate } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";

const str = (fd: FormData, k: string, max = 400) => String(fd.get(k) ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** 관리자 '다음세대와 함께' 카드 저장 (주일 날짜별 하나). 영상 칸을 비우면 그날 주일 설교 영상을 찾아 붙임 */
export async function saveNextGen(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const date = str(fd, "sermon_date");
  if (!isValidDate(date)) return { ok: false, message: "주일 날짜를 골라 주세요." };
  const row = {
    sermon_date: date,
    sermon_title: str(fd, "sermon_title", 120),
    theme: str(fd, "theme"),
    theme_ref: str(fd, "theme_ref", 60),
    verse: str(fd, "verse", 600),
    verse_ref: str(fd, "verse_ref", 60),
    wake: str(fd, "wake"),
    meal: str(fd, "meal"),
    road: str(fd, "road"),
    sleep: str(fd, "sleep"),
    video_id: str(fd, "video_id").match(/(?:v=|youtu\.be\/|live\/|^)([\w-]{11})(?:\b|$)/)?.[1] ?? null,
    updated_at: new Date().toISOString(),
  };
  if (!row.sermon_title || !row.theme) return { ok: false, message: "설교 제목과 주제를 적어 주세요." };
  if (![row.wake, row.meal, row.road, row.sleep].some(Boolean)) return { ok: false, message: "네 칸 중 하나 이상 적어 주세요." };
  if (!row.video_id) {
    const { data: v } = await supabase.from("videos").select("video_id").eq("kind", "sermon").eq("video_date", date).limit(1).maybeSingle();
    row.video_id = (v as { video_id: string } | null)?.video_id ?? null;
  }
  const old = str(fd, "old_date");
  if (old && old !== date) await supabase.from("next_gen_cards").delete().eq("sermon_date", old);
  const { error } = await supabase.from("next_gen_cards").upsert(row);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  revalidatePath("/sermons");
  redirect("/admin/nextgen?saved=1");
}

export async function deleteNextGen(fd: FormData) {
  const { supabase } = await requireAdmin();
  const date = str(fd, "sermon_date");
  if (isValidDate(date)) await supabase.from("next_gen_cards").delete().eq("sermon_date", date);
  revalidatePath("/sermons");
  redirect("/admin/nextgen?saved=deleted");
}
