"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, SUPABASE_NOT_CONFIGURED } from "@/lib/supabase/env";
import { safeNext } from "@/lib/auth";
import type { ActionState } from "@/lib/types";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { ok: false, message: SUPABASE_NOT_CONFIGURED };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: str(formData, "email"),
    password: String(formData.get("password") ?? ""),
  });
  if (error) {
    const msg = error.message.toLowerCase().includes("not confirmed")
      ? "이메일 인증이 아직 완료되지 않았습니다. 가입 시 받은 메일의 링크를 눌러 주세요."
      : "이메일 또는 비밀번호가 올바르지 않습니다.";
    return { ok: false, message: msg };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { ok: false, message: SUPABASE_NOT_CONFIGURED };
  const email = str(formData, "email");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("passwordConfirm") ?? "");
  const name = str(formData, "name");
  const phone = str(formData, "phone");

  if (!name || !email || !phone) return { ok: false, message: "이름, 이메일, 휴대폰은 꼭 입력해 주세요." };
  if (password.length < 8) return { ok: false, message: "비밀번호는 8자 이상이어야 합니다." };
  if (password !== confirm) return { ok: false, message: "비밀번호 확인이 일치하지 않습니다." };
  if (formData.get("privacy") !== "on") return { ok: false, message: "개인정보 수집·이용에 동의해 주세요." };

  const origin =
    (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/pending`,
      // DB 트리거(handle_new_user)가 이 값으로 profiles 행을 만듭니다
      data: {
        name,
        phone,
        birth_date: str(formData, "birth_date"),
        gender: str(formData, "gender"),
        address: str(formData, "address"),
        district: str(formData, "district"),
        position: str(formData, "position"),
        baptism: str(formData, "baptism"),
        registered_at: str(formData, "registered_at"),
        family_note: str(formData, "family_note"),
        privacy_agreed_at: new Date().toISOString(),
      },
    },
  });

  if (error) {
    const already = error.message.toLowerCase().includes("already");
    const lower = error.message.toLowerCase();
    if (lower.includes("not authorized") || lower.includes("rate limit")) {
      return { ok: false, message: "지금은 인증 메일을 보낼 수 없습니다. 잠시 후 다시 시도하거나 교회 사무실에 문의해 주세요." };
    }
    return { ok: false, message: already ? "이미 가입된 이메일입니다." : `가입 중 오류가 발생했습니다: ${error.message}` };
  }
  // Supabase 에서 '이메일 인증'을 끈 경우 바로 로그인 상태가 됨 → 승인 대기 화면으로
  redirect(data.session ? "/pending" : "/signup/done");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
