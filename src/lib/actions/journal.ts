"use server";

import { revalidatePath } from "next/cache";
import { requireApproved } from "@/lib/auth";
import { isValidDate } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";

export async function saveJournal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const date = String(formData.get("date") ?? "");
  if (!isValidDate(date)) return { ok: false, message: "날짜가 올바르지 않습니다." };

  const { supabase, user } = await requireApproved(`/meditation/${date}`);
  const body = String(formData.get("body") ?? "").slice(0, 20000);

  const { error } = await supabase.from("journals").upsert(
    { user_id: user.id, reading_date: date, body, updated_at: new Date().toISOString() },
    { onConflict: "user_id,reading_date" },
  );
  if (error) return { ok: false, message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };

  revalidatePath("/meditation/my");
  const time = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", timeStyle: "short" }).format(new Date());
  return { ok: true, message: `저장했습니다 (${time})` };
}
