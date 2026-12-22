"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isPlanKey, planLabel } from "@/data/readingPlan";
import { getMyTalents, talentYear, type TalentSummary } from "@/lib/talents";

export type ToggleResult = {
  ok: boolean;
  message: string;
  checked?: boolean; // 바뀐 뒤 상태
  earned?: boolean; // 이번에 1달란트 받음
  label?: string;
  summary?: TalentSummary;
};

/** 성경일독 본문 체크/풀기 — 본문 하나에 1달란트, 체크를 풀면 1달란트가 빠짐 */
export async function toggleReading(key: string, check: boolean): Promise<ToggleResult> {
  if (!isPlanKey(key)) return { ok: false, message: "일독표에 없는 본문입니다." };
  if (!isSupabaseConfigured) return { ok: false, message: "회원 기능을 준비하고 있습니다." };
  const { supabase, user, profile } = await getSession();
  if (!user) return { ok: false, message: "로그인이 필요합니다." };
  if (profile?.status !== "approved") return { ok: false, message: "교회에서 등록을 승인한 뒤 체크할 수 있습니다." };

  const year = talentYear();
  let earned = false;
  if (check) {
    const { error, data } = await supabase
      .from("reading_checks")
      .upsert({ user_id: user.id, year, plan_key: key }, { onConflict: "user_id,year,plan_key", ignoreDuplicates: true })
      .select("plan_key");
    if (error) return { ok: false, message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
    earned = (data ?? []).length > 0;
  } else {
    const { error } = await supabase.from("reading_checks").delete().eq("user_id", user.id).eq("year", year).eq("plan_key", key);
    if (error) return { ok: false, message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  const summary = await getMyTalents(supabase, user.id, year);
  revalidatePath("/talents");
  return { ok: true, message: "", checked: check, earned, label: planLabel(key), summary };
}

/** 첫 화면 카드·메뉴용: 로그인한 승인 성도의 올해 달란트 (아니면 null) */
export async function getMyTalentSummary(): Promise<TalentSummary | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { supabase, user, profile } = await getSession();
    if (!user || profile?.status !== "approved") return null;
    return await getMyTalents(supabase, user.id);
  } catch {
    return null;
  }
}
