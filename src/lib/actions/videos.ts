"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { syncVideos } from "@/lib/videos";
import type { ActionState } from "@/lib/types";

const refresh = () => {
  revalidatePath("/");
  revalidatePath("/sermons");
  revalidatePath("/admin/videos");
};

/** 관리자: 지금 바로 유튜브에서 새 영상 가져오기 */
export async function syncNow(_prev: ActionState): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  try {
    const { checked, added } = await syncVideos(supabase, "");
    refresh();
    return { ok: true, message: added ? `새 영상 ${added}편을 가져왔습니다.` : `새 영상이 없습니다. (최근 ${checked}편 확인)` };
  } catch (err) {
    return { ok: false, message: `가져오지 못했습니다: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/** 관리자: 목록에서 숨기기/다시 보이기, 주일 설교↔기도회 바꾸기 */
export async function updateVideo(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("video_id") ?? "");
  const op = String(formData.get("op") ?? "");
  if (!id) return;
  if (op === "hide" || op === "show") await supabase.from("videos").update({ hidden: op === "hide" }).eq("video_id", id);
  if (op === "sermon" || op === "prayer") await supabase.from("videos").update({ kind: op }).eq("video_id", id);
  refresh();
}
