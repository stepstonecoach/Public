import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

/**
 * 가입 확인 메일의 링크, 소셜 로그인이 돌아오는 곳.
 * - token_hash 방식(권장, 다른 기기에서 메일을 열어도 동작): Supabase 이메일 템플릿 수정 필요 (README 참고)
 * - code 방식(기본 템플릿): 가입한 브라우저에서 열어야 동작
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNext(searchParams.get("next"), "/pending");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  } else if (code) {
    // 이메일 확인 링크(code) 또는 소셜 로그인(카카오·네이버·구글)에서 돌아온 경우
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // 소셜로 처음 가입했으면 교적카드부터 작성
      const { data: p } = await supabase.from("profiles").select("privacy_agreed_at").eq("id", data.user.id).maybeSingle();
      if (!p?.privacy_agreed_at && next !== "/reset-password") return NextResponse.redirect(`${origin}/signup`);
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=confirm`);
}
