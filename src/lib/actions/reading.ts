"use server";

import { getSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isValidDate } from "@/lib/meditations";

/**
 * 묵상 패널 위쪽에 보여 줄 날짜별 본문
 * - full: 관리자가 입력한 본문 (누구나)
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
    // 본문·해설은 누구나 볼 수 있음 (첫 화면 '오늘의 말씀 묵상' 팝업)
    const { supabase } = await getSession();
    const { data } = await supabase
      .from("daily_readings")
      .select("reference, title, scripture")
      .eq("reading_date", date)
      .maybeSingle();
    const r = data as { reference: string; title: string | null; scripture: string | null } | null;
    return { date, reference: r?.reference ?? "", title: r?.title ?? null, scripture: r?.scripture ?? null, access: "full" };
  } catch {
    return empty;
  }
}
