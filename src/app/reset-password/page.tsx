import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import ResetForm from "./ResetForm";

export const metadata: Metadata = { title: "새 비밀번호" };
export const dynamic = "force-dynamic";

/** 비밀번호 재설정 메일의 링크 → /auth/callback → 여기 (그 링크로 잠시 로그인된 상태) */
export default async function ResetPasswordPage() {
  let signedIn = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    signedIn = !!user;
  }
  return (
    <Container className="mt-16 max-w-md">
      <h1 className="text-2xl font-bold text-gray-900">새 비밀번호 정하기</h1>
      {signedIn ? (
        <ResetForm />
      ) : (
        <div className="mt-6 space-y-4 text-sm text-gray-600">
          <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">재설정 링크가 만료되었거나 이미 사용되었습니다.</p>
          <Link href="/forgot-password" className="inline-block font-semibold text-brand-700 hover:underline">
            비밀번호 찾기 다시 하기 →
          </Link>
        </div>
      )}
    </Container>
  );
}
