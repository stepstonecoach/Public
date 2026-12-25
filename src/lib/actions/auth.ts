"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, SUPABASE_NOT_CONFIGURED } from "@/lib/supabase/env";
import { safeNext } from "@/lib/auth";
import type { ActionState } from "@/lib/types";
import { hasMinorFamily, parseRegistry, validateRegistry } from "@/lib/registry";
import { todayKST } from "@/lib/meditations";
import { getActiveCellNames } from "@/lib/cells";

/** 화면에서 줄여 보낸 사진(data:image/jpeg;base64,...) → 바이트. 2MB 넘거나 형식이 다르면 무시 */
function decodePhoto(dataUrl: string): Uint8Array | null {
  const m = dataUrl.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  const bytes = Buffer.from(m[1], "base64");
  if (bytes.length === 0 || bytes.length > 2 * 1024 * 1024) return null;
  // JPEG 시작 표시 확인
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  return new Uint8Array(bytes);
}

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
  const r = parseRegistry(formData);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "로그인에 쓸 이메일을 확인해 주세요." };
  if (password.length < 8) return { ok: false, message: "비밀번호는 8자 이상이어야 합니다." };
  if (password !== confirm) return { ok: false, message: "비밀번호 확인이 일치하지 않습니다." };
  const invalid = validateRegistry(r);
  if (invalid) return { ok: false, message: invalid };
  if (formData.get("privacy") !== "on") return { ok: false, message: "[필수] 개인정보 수집·이용에 동의해 주세요." };
  // 소속기관은 관리자가 등록한 목록에 있는 것만 허용
  if (r.cell && !(await getActiveCellNames()).includes(r.cell)) r.cell = null;
  const consentMinor = formData.get("consent_minor") === "on";
  if (hasMinorFamily(r.family) && !consentMinor) {
    return { ok: false, message: "만 14세 미만 가족을 적으셨습니다. 법정대리인 동의에 체크해 주세요." };
  }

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
        ...r,
        registered_at: r.registered_at ?? todayKST(),
        privacy_agreed_at: new Date().toISOString(),
        consent_minor: consentMinor,
        consent_directory: formData.get("consent_directory") === "on",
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
  // 교적 사진 (선택) — 이메일 인증을 끈 상태라 가입과 동시에 로그인되어 바로 올릴 수 있음
  if (data.session && data.user) {
    const photo = decodePhoto(String(formData.get("photo") ?? ""));
    if (photo) {
      const path = `${data.user.id}/photo.jpg`;
      const up = await supabase.storage
        .from("member-photos")
        .upload(path, photo, { contentType: "image/jpeg", upsert: true });
      if (!up.error) await supabase.from("profiles").update({ photo_path: path }).eq("id", data.user.id);
    }
  }

  // Supabase 에서 '이메일 인증'을 끈 경우 바로 로그인 상태가 됨 → 승인 대기 화면으로
  redirect(data.session ? "/pending" : "/signup/done");
}

export async function logout() {
  const supabase = await createClient();
  // 이 기기만 로그아웃 (기본값 global 은 다른 휴대폰·PC의 로그인까지 모두 끊음)
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

/**
 * 소셜 로그인(카카오·네이버·구글)으로 처음 들어온 성도의 교적카드 작성
 * 계정은 이미 만들어졌으므로 profiles 만 채움 (상태는 '승인 대기' 그대로)
 */
export async function completeRegistry(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { ok: false, message: SUPABASE_NOT_CONFIGURED };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "로그인이 풀렸습니다. 다시 로그인해 주세요." };

  const r = parseRegistry(formData);
  const invalid = validateRegistry(r);
  if (invalid) return { ok: false, message: invalid };
  if (formData.get("privacy") !== "on") return { ok: false, message: "[필수] 개인정보 수집·이용에 동의해 주세요." };
  if (r.cell && !(await getActiveCellNames()).includes(r.cell)) r.cell = null;
  const consentMinor = formData.get("consent_minor") === "on";
  if (hasMinorFamily(r.family) && !consentMinor) {
    return { ok: false, message: "만 14세 미만 가족을 적으셨습니다. 법정대리인 동의에 체크해 주세요." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      ...r,
      registered_at: r.registered_at ?? todayKST(),
      privacy_agreed_at: new Date().toISOString(),
      consent_minor: consentMinor,
      consent_directory: formData.get("consent_directory") === "on",
    })
    .eq("id", user.id);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };

  const photo = decodePhoto(String(formData.get("photo") ?? ""));
  if (photo) {
    const path = `${user.id}/photo.jpg`;
    const up = await supabase.storage.from("member-photos").upload(path, photo, { contentType: "image/jpeg", upsert: true });
    if (!up.error) await supabase.from("profiles").update({ photo_path: path }).eq("id", user.id);
  }
  redirect("/pending");
}

/**
 * 비밀번호 찾기 — 재설정 메일 보내기
 * 가입 여부를 알려 주지 않도록 결과는 항상 같은 문구
 */
export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { ok: false, message: SUPABASE_NOT_CONFIGURED };
  const email = str(formData, "email");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "가입할 때 쓴 이메일을 확인해 주세요." };
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });
  if (error && /rate limit|seconds/i.test(error.message)) {
    return { ok: false, message: "메일을 너무 자주 요청했습니다. 잠시 후 다시 시도해 주세요." };
  }
  if (error && /smtp|sending|not authorized/i.test(error.message)) {
    return { ok: false, message: "지금은 메일을 보낼 수 없습니다. 교회 사무실에 문의해 주세요." };
  }
  return { ok: true, message: "가입된 이메일이면 비밀번호 재설정 메일을 보냈습니다. 메일함(스팸함 포함)을 확인해 주세요." };
}

/** 메일의 링크로 들어온 뒤 새 비밀번호 저장 */
export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { ok: false, message: SUPABASE_NOT_CONFIGURED };
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("passwordConfirm") ?? "");
  if (password.length < 8) return { ok: false, message: "비밀번호는 8자 이상이어야 합니다." };
  if (password !== confirm) return { ok: false, message: "비밀번호 확인이 일치하지 않습니다." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "재설정 링크가 만료되었습니다. 비밀번호 찾기를 다시 해 주세요." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const same = /different from the old|same/i.test(error.message);
    return { ok: false, message: same ? "이전과 다른 비밀번호를 입력해 주세요." : `저장하지 못했습니다: ${error.message}` };
  }
  return { ok: true, message: "비밀번호를 바꿨습니다. 이제 새 비밀번호로 로그인할 수 있습니다." };
}

/**
 * 내 정보(교적) 수정 — 교인등록을 낸 뒤에도 본인이 고침 (승인 대기·승인 모두)
 * 교인번호·소속기관·등록일·승인 상태 등 교회가 관리하는 항목은 바꾸지 않음 (DB 트리거도 막음)
 */
export async function updateMyProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { ok: false, message: SUPABASE_NOT_CONFIGURED };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "로그인이 풀렸습니다. 다시 로그인해 주세요." };

  const r = parseRegistry(formData);
  const invalid = validateRegistry(r);
  if (invalid) return { ok: false, message: invalid };
  // 교회가 관리하는 항목은 빼고 저장
  const { member_no: _no, cell: _cell, registered_at: _reg, ...mine } = r;
  void _no;
  void _cell;
  void _reg;

  const { data: before } = await supabase.from("profiles").select("consent_minor").eq("id", user.id).maybeSingle();
  const consentMinor = formData.get("consent_minor") === "on" || Boolean((before as { consent_minor?: boolean } | null)?.consent_minor);
  if (hasMinorFamily(mine.family) && !consentMinor) {
    return { ok: false, message: "만 14세 미만 가족을 적으셨습니다. 법정대리인 동의에 체크해 주세요." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ ...mine, consent_minor: consentMinor, consent_directory: formData.get("consent_directory") === "on" })
    .eq("id", user.id);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };

  const photo = decodePhoto(String(formData.get("photo") ?? ""));
  if (photo) {
    const path = `${user.id}/photo.jpg`;
    const up = await supabase.storage.from("member-photos").upload(path, photo, { contentType: "image/jpeg", upsert: true });
    if (!up.error) await supabase.from("profiles").update({ photo_path: path }).eq("id", user.id);
  }
  return { ok: true, message: "내 정보를 저장했습니다." };
}
