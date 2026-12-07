import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import SocialLogin from "@/components/SocialLogin";
import { safeNext } from "@/lib/auth";
import { getEnabledProviders } from "@/lib/social";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const providers = await getEnabledProviders();
  return (
    <Container className="mt-16 max-w-md">
      <h1 className="text-2xl font-bold text-gray-900">로그인</h1>
      <p className="mt-2 text-sm text-gray-600">매일묵상은 등록된 성도만 이용할 수 있습니다.</p>
      {(error === "setup" || !isSupabaseConfigured) && (
        <p className="mt-4 rounded-lg bg-accent-100 px-3 py-2 text-sm text-accent-700">
          회원 기능을 준비하고 있습니다. 설정이 끝나면 로그인과 매일묵상을 이용하실 수 있습니다.
        </p>
      )}
      {next?.includes("meditate=1") && (
        <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
          작성하던 묵상은 이 기기에 임시 저장되어 있습니다. 로그인하면 그대로 이어서 저장할 수 있어요.
        </p>
      )}
      {error === "confirm" && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          인증 링크를 처리하지 못했습니다. 인증은 이미 완료되었을 수 있으니 먼저 로그인해 보시고, 안 되면 교회 사무실에 문의해 주세요.
        </p>
      )}
      {providers.length > 0 && (
        <div className="mt-8">
          <SocialLogin providers={providers} next={safeNext(next)} />
          <div className="mt-6 flex items-center gap-3 text-xs text-gray-400">
            <span className="h-px flex-1 bg-gray-200" />
            또는 이메일로 로그인
            <span className="h-px flex-1 bg-gray-200" />
          </div>
        </div>
      )}
      <LoginForm next={next ?? "/meditation"} />
      <p className="mt-6 text-center text-sm text-gray-600">
        아직 회원이 아니신가요?{" "}
        <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
          성도 등록 신청
        </Link>
      </p>
    </Container>
  );
}
