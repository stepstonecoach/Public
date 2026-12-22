import type { SupabaseClient } from "@supabase/supabase-js";
import { todayKST } from "@/lib/meditations";
import { PLAN_TOTAL } from "@/data/readingPlan";

/** 달란트는 서울 기준 그해(1월 1일 새로 시작) */
export const talentYear = () => Number(todayKST().slice(0, 4));

export type TalentSummary = {
  year: number;
  reading: number; // 성경일독 체크 수 (최대 365)
  meditation: number; // 그날 묵상한 날 수
  total: number;
  planTotal: number;
};

export async function getMyTalents(supabase: SupabaseClient, userId: string, year = talentYear()): Promise<TalentSummary> {
  const [{ count }, { data: med }] = await Promise.all([
    supabase.from("reading_checks").select("plan_key", { count: "exact", head: true }).eq("user_id", userId).eq("year", year),
    supabase.rpc("my_meditation_talents", { p_year: year }),
  ]);
  const reading = Math.min(count ?? 0, PLAN_TOTAL);
  const meditation = typeof med === "number" ? med : 0;
  return { year, reading, meditation, total: reading + meditation, planTotal: PLAN_TOTAL };
}

export async function getMyCheckedKeys(supabase: SupabaseClient, userId: string, year = talentYear()) {
  const { data } = await supabase.from("reading_checks").select("plan_key").eq("user_id", userId).eq("year", year);
  return ((data ?? []) as { plan_key: string }[]).map((r) => r.plan_key);
}
