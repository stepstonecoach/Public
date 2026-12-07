"use server";

import { getSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isValidDate } from "@/lib/meditations";

/**
 * 묵상 패널 위쪽에 보여 줄 날짜별 본문
 * - full: 승인된 성도 → 관리자가 입력한 본문 전체
 * - reference: 그 외 → 본문 범위만 (본문 내용은 회원 전용)
 * - none: 회원 기능 미설정
 */
export type ReadingView = {
  date: string;
  reference: string;
  title: string | null;
  scripture: string | null;
  access: "full" | "reference" | "none";
};

export async function getReading(date: string): Promise<ReadingView | null> {
  if (!isValidDate(date)) return null;
  const empty: ReadingView = { date, reference: "", title: null, scripture: null, access: "none" };
  if (!isSupabaseConfigured) return empty;

  try {
    const { supabase, profile } = await getSession();

    if (profile?.status === "approved") {
      const { data } = await supabase
        .from("daily_readings")
        .select("reference, title, scripture")
        .eq("reading_date", date)
        .maybeSingle();
      const r = data as { reference: string; title: string | null; scripture: string | null } | null;
      return { date, reference: r?.reference ?? "", title: r?.title ?? null, scripture: r?.scripture ?? null, access: "full" };
    }

    const { data } = await supabase.rpc("reading_reference", { d: date });
    return { date, reference: typeof data === "string" ? data : "", title: null, scripture: null, access: "reference" };
  } catch {
    return empty;
  }
}
