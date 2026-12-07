import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/** 현재 로그인한 사용자와 성도 정보 (없으면 null) */
export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { supabase, user, profile: (data as Profile | null) ?? null };
}

/** 승인된 성도만 통과. 아니면 로그인/승인대기 페이지로 이동 */
export async function requireApproved(next = "/meditation") {
  const ctx = await getSession();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  // 소셜 로그인으로 처음 들어와 교적카드를 아직 쓰지 않은 경우
  if (ctx.profile && !ctx.profile.privacy_agreed_at) redirect("/signup");
  if (!ctx.profile || ctx.profile.status !== "approved") redirect("/pending");
  return { supabase: ctx.supabase, user: ctx.user, profile: ctx.profile };
}

/** 관리자만 통과 */
export async function requireAdmin() {
  const ctx = await requireApproved("/admin");
  if (ctx.profile.role !== "admin") redirect("/");
  return ctx;
}

/** 셀리더(또는 관리자)만 통과 */
export async function requireCellLeader(next = "/cell-report") {
  const ctx = await requireApproved(next);
  if (!ctx.profile.is_cell_leader && ctx.profile.role !== "admin") redirect("/");
  return ctx;
}

/** 로그인 후 이동할 경로 검증 (외부 사이트로 튕기는 것 방지) */
export function safeNext(value: unknown, fallback = "/meditation"): string {
  const s = typeof value === "string" ? value : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : fallback;
}
