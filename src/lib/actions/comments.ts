"use server";

import { revalidatePath } from "next/cache";
import { requireApproved } from "@/lib/auth";
import type { ActionState } from "@/lib/types";

/** 공개 묵상에 댓글 달기 (승인 성도) */
export async function addComment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireApproved("/meditation/shared");
  const meditationId = String(formData.get("meditation_id") ?? "");
  const body = String(formData.get("body") ?? "").trim().slice(0, 1000);
  if (!meditationId) return { ok: false, message: "잘못된 요청입니다." };
  if (!body) return { ok: false, message: "댓글 내용을 적어 주세요." };

  const { error } = await supabase.from("meditation_comments").insert({ meditation_id: meditationId, body });
  if (error) return { ok: false, message: "댓글을 남기지 못했습니다. 글이 비공개로 바뀌었을 수 있습니다." };
  revalidatePath("/meditation/shared");
  return { ok: true, message: "댓글을 남겼습니다." };
}

/** 댓글 지우기 (본인·묵상 작성자·관리자 — DB 정책이 확인) */
export async function deleteComment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireApproved("/meditation/shared");
  const id = String(formData.get("id") ?? "");
  const { error, count } = await supabase.from("meditation_comments").delete({ count: "exact" }).eq("id", id);
  if (error || !count) return { ok: false, message: "지울 수 없는 댓글입니다." };
  revalidatePath("/meditation/shared");
  return { ok: true, message: "댓글을 지웠습니다." };
}
