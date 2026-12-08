"use server";

import { getSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isValidDate } from "@/lib/meditations";
import type { SharedMeditation } from "@/lib/types";

const SHARED_PAGE_SIZE = 5;

/** 첫 화면 '오늘의 말씀 묵상' 팝업에 필요한 것 한 번에 */
export type TodayWord = {
  date: string;
  reference: string;
  title: string | null;
  scripture: string | null;
  commentary: string | null;
  /** guest: 로그인 안 함 · registry: 교적카드 미작성 · pending: 승인 대기 · approved: 승인 성도 */
  member: "guest" | "registry" | "pending" | "approved";
  myNotes: { id: string; content: string; is_public: boolean; created_at: string }[];
  shared: SharedPage;
};

export type SharedPage = { items: SharedMeditation[]; total: number; page: number };

const EMPTY_SHARED: SharedPage = { items: [], total: 0, page: 1 };

export async function getTodayWord(date: string): Promise<TodayWord | null> {
  if (!isValidDate(date)) return null;
  const base: TodayWord = {
    date,
    reference: "",
    title: null,
    scripture: null,
    commentary: null,
    member: "guest",
    myNotes: [],
    shared: EMPTY_SHARED,
  };
  if (!isSupabaseConfigured) return base;

  try {
    const { supabase, user, profile } = await getSession();
    const [{ data: r }, { data: c }] = await Promise.all([
      supabase.from("daily_readings").select("reference, title, scripture").eq("reading_date", date).maybeSingle(),
      supabase.from("commentaries").select("body").eq("reading_date", date).maybeSingle(),
    ]);
    const reading = r as { reference: string; title: string | null; scripture: string | null } | null;
    const word: TodayWord = {
      ...base,
      reference: reading?.reference ?? "",
      title: reading?.title ?? null,
      scripture: reading?.scripture?.trim() || null,
      commentary: (c as { body: string } | null)?.body?.trim() || null,
    };

    if (!user) return word;
    if (!profile?.privacy_agreed_at) return { ...word, member: "registry" };
    if (profile.status !== "approved") return { ...word, member: "pending" };

    const [{ data: mine }, shared] = await Promise.all([
      supabase
        .from("meditations")
        .select("id, content, is_public, created_at")
        .eq("user_id", user.id)
        .eq("meditation_date", date)
        .order("created_at", { ascending: false }),
      getSharedPage(date, 1),
    ]);
    return { ...word, member: "approved", myNotes: (mine ?? []) as TodayWord["myNotes"], shared };
  } catch {
    return base;
  }
}

/** 그 날 성도들이 공개한 묵상 — 5개씩 (승인 성도만, 아니면 빈 목록) */
export async function getSharedPage(date: string, page: number): Promise<SharedPage> {
  if (!isValidDate(date) || !isSupabaseConfigured) return EMPTY_SHARED;
  const p = Math.max(1, Math.trunc(page) || 1);
  try {
    const { supabase } = await getSession();
    const { data } = await supabase.rpc("shared_meditations", {
      p_date: date,
      p_limit: SHARED_PAGE_SIZE,
      p_offset: (p - 1) * SHARED_PAGE_SIZE,
    });
    const items = (data ?? []) as SharedMeditation[];
    return { items, total: Number(items[0]?.total ?? 0), page: p };
  } catch {
    return EMPTY_SHARED;
  }
}
