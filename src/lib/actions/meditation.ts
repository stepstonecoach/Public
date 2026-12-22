"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isValidDate, todayKST } from "@/lib/meditations";
import { getMyTalents, type TalentSummary } from "@/lib/talents";

export type MeditationInput = {
  id?: string; // 있으면 수정, 없으면 새로 저장
  date: string; // YYYY-MM-DD
  passage: string; // 오늘의 본문 제목
  content: string; // 나의 묵상
  prayer: string; // 오늘의 기도 (선택)
  isPublic: boolean; // 성도들과 은혜 나누기
};

/**
 * code
 * - auth: 로그인 필요 → 화면에서 초안을 보관하고 로그인 페이지로 이동
 * - pending: 아직 교회 승인 전
 * - setup: Supabase 미설정
 * - invalid / error: 입력 오류, 저장 실패
 */
export type MeditationResult = {
  ok: boolean;
  code?: "auth" | "pending" | "setup" | "invalid" | "error";
  message: string;
  id?: string;
  /** 그날 묵상을 처음 남겨 1달란트를 받았으면 */
  talent?: { earned: boolean; summary: TalentSummary; date: string };
};

const DRAFT_KEPT = "작성한 내용은 이 기기에 임시 저장되어 있습니다.";

async function getWriter() {
  if (!isSupabaseConfigured) {
    const result: MeditationResult = { ok: false, code: "setup", message: `회원 기능을 준비하고 있습니다. ${DRAFT_KEPT}` };
    return { ok: false as const, result };
  }
  const { supabase, user, profile } = await getSession();
  if (!user) {
    const result: MeditationResult = { ok: false, code: "auth", message: `로그인이 필요합니다. ${DRAFT_KEPT}` };
    return { ok: false as const, result };
  }
  if (profile?.status !== "approved") {
    const result: MeditationResult = {
      ok: false,
      code: "pending",
      message: `교회에서 등록을 승인한 뒤 저장할 수 있습니다. ${DRAFT_KEPT}`,
    };
    return { ok: false as const, result };
  }
  return { ok: true as const, supabase, user };
}

export async function saveMeditation(input: MeditationInput): Promise<MeditationResult> {
  const date = String(input?.date ?? "");
  const passage = String(input?.passage ?? "").trim();
  const content = String(input?.content ?? "").replace(/\r\n/g, "\n").trim();
  const prayer = String(input?.prayer ?? "").replace(/\r\n/g, "\n").trim();

  if (!isValidDate(date)) return { ok: false, code: "invalid", message: "묵상 날짜를 확인해 주세요." };
  if (!content) return { ok: false, code: "invalid", message: "나의 묵상 내용을 적어 주세요." };
  if (content.length > 20000) return { ok: false, code: "invalid", message: "묵상 내용이 너무 깁니다. (최대 20,000자)" };
  if (passage.length > 200) return { ok: false, code: "invalid", message: "본문 제목이 너무 깁니다. (최대 200자)" };
  if (prayer.length > 5000) return { ok: false, code: "invalid", message: "기도 내용이 너무 깁니다. (최대 5,000자)" };

  const w = await getWriter();
  if (!w.ok) return w.result;
  const { supabase, user } = w;

  const row = {
    meditation_date: date,
    passage_title: passage,
    content,
    prayer: prayer || null,
    is_public: Boolean(input.isPublic),
  };

  // 같은 날 같은 내용이 이미 저장돼 있으면 새로 만들지 않고 그 글을 고침
  // (다른 탭·기기에 남아 있던 임시 저장 글을 다시 저장해 두 번 올라가는 것을 막음)
  let targetId = input.id;
  if (!targetId) {
    const { data: same } = await supabase
      .from("meditations")
      .select("id")
      .eq("user_id", user.id)
      .eq("meditation_date", date)
      .eq("content", content)
      .limit(1)
      .maybeSingle();
    if (same) targetId = (same as { id: string }).id;
  }

  // 오늘 말씀에 오늘 처음 남긴 노트면 1달란트 (지난 날짜는 저장만)
  const isToday = date === todayKST();
  const before = isToday && !targetId ? await getMyTalents(supabase, user.id) : null;

  const { data, error } = targetId
    ? await supabase.from("meditations").update(row).eq("id", targetId).eq("user_id", user.id).select("id").maybeSingle()
    : await supabase.from("meditations").insert({ ...row, user_id: user.id }).select("id").single();

  if (error || !data) {
    return { ok: false, code: "error", message: `저장하지 못했습니다. 잠시 후 다시 시도해 주세요. ${DRAFT_KEPT}` };
  }

  revalidatePath("/meditation/my");
  revalidatePath(`/meditation/${date}`);
  let talent: MeditationResult["talent"];
  if (before) {
    const after = await getMyTalents(supabase, user.id);
    talent = { earned: after.meditation > before.meditation, summary: after, date };
    if (talent.earned) revalidatePath("/talents");
  }
  return {
    ok: true,
    id: (data as { id: string }).id,
    talent,
    message: !isToday && !input.id && !targetId
      ? "묵상을 저장했습니다. 지난 날짜의 노트라 달란트는 적립되지 않습니다."
      : input.id ? "묵상을 수정했습니다." : targetId ? "이미 저장된 묵상입니다. 같은 글을 한 번만 남겼습니다." : "묵상을 저장했습니다. 은혜가 가득한 하루 되세요!",
  };
}

export async function deleteMeditation(id: string): Promise<MeditationResult> {
  if (!id) return { ok: false, code: "invalid", message: "잘못된 요청입니다." };
  if (!isSupabaseConfigured) return { ok: false, code: "setup", message: "회원 기능을 준비하고 있습니다." };
  const { supabase, user } = await getSession();
  if (!user) return { ok: false, code: "auth", message: "로그인이 필요합니다." };

  const { data, error } = await supabase
    .from("meditations")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("meditation_date");
  if (error || !data?.length) return { ok: false, code: "error", message: "삭제하지 못했습니다." };

  revalidatePath("/meditation/my");
  revalidatePath(`/meditation/${(data[0] as { meditation_date: string }).meditation_date}`);
  return { ok: true, message: "묵상을 삭제했습니다." };
}
