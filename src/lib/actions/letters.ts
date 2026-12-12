"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isValidDate } from "@/lib/meditations";
import { isUuid } from "@/lib/news";
import type { ActionState } from "@/lib/types";
import type { LetterFile } from "@/lib/letters";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const okPath = (p: unknown): p is string => typeof p === "string" && /^[\w./-]+$/.test(p) && !p.includes("..");

/** 관리자 기도편지 등록 — 파일은 브라우저에서 저장소(mission-letters)에 먼저 올림 */
export async function saveLetter(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const missionId = str(fd, "mission_id");
  const date = str(fd, "letter_date");
  const title = str(fd, "title").replace(/\s+/g, " ").slice(0, 200);
  if (!isUuid(missionId)) return { ok: false, message: "선교지를 찾지 못했습니다." };
  if (!isValidDate(date)) return { ok: false, message: "날짜를 골라 주세요." };
  let files: LetterFile[] = [];
  try {
    files = (JSON.parse(str(fd, "files") || "[]") as LetterFile[])
      .filter((f) => okPath(f?.path))
      .map((f) => ({ path: f.path, name: String(f.name ?? "").slice(0, 120), type: String(f.type ?? "") }))
      .slice(0, 20);
  } catch {
    return { ok: false, message: "파일 목록을 읽지 못했습니다." };
  }
  if (!files.length) return { ok: false, message: "편지 파일을 올려 주세요." };
  const { error } = await supabase.from("mission_letters").insert({ mission_id: missionId, letter_date: date, title, files });
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  revalidatePath(`/admin/missions/${missionId}/letters`);
  return { ok: true, message: "기도편지를 올렸습니다." };
}

export async function deleteLetter(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(fd, "id");
  const missionId = str(fd, "mission_id");
  if (isUuid(id)) {
    const { data } = await supabase.from("mission_letters").select("files").eq("id", id).maybeSingle();
    const paths = ((data?.files ?? []) as LetterFile[]).map((f) => f.path);
    if (paths.length) await supabase.storage.from("mission-letters").remove(paths);
    await supabase.from("mission_letters").delete().eq("id", id);
  }
  revalidatePath(`/admin/missions/${missionId}/letters`);
}
