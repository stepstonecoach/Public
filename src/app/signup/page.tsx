import type { Metadata } from "next";
import Container from "@/components/Container";
import { church } from "@/data/church";
import { redirect } from "next/navigation";
import SocialLogin from "@/components/SocialLogin";
import { socialProviders } from "@/data/church";
import { getSession } from "@/lib/auth";
import { getActiveCellNames } from "@/lib/cells";
import { getEnabledProviders } from "@/lib/social";
import SignupForm from "./SignupForm";

export const metadata: Metadata = { title: "성도 등록 (온라인 교적카드)" };

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const [cells, providers, { user, profile }] = await Promise.all([getActiveCellNames(), getEnabledProviders(), getSession()]);

  // 이미 교적카드를 낸 사람은 승인 대기/묵상으로
  if (user && profile?.privacy_agreed_at) redirect("/pending");

  // 소셜 로그인으로 막 가입한 사람: 교적카드만 작성
  const providerId = (user?.app_metadata?.provider as string | undefined) ?? "";
  const complete = user
    ? {
        name: profile?.name || String(user.user_metadata?.full_name ?? user.user_metadata?.name ?? ""),
        email: user.email ?? "",
        providerLabel: socialProviders.find((p) => p.id === providerId || p.settingsKey === providerId)?.label ?? "소셜",
      }
    : undefined;
  return (
    <div className="bg-gray-50 pb-12">
      <Container className="max-w-4xl pt-8">
        <section className="rounded-3xl bg-gradient-to-br from-brand-900 to-brand-700 px-6 py-7 text-white sm:px-9">
          <p className="text-xs font-semibold tracking-widest text-accent-300">ONLINE CHURCH REGISTRY</p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{church.name} 온라인 교적카드</h1>
          <p className="mt-3 text-sm leading-7 text-brand-50 sm:text-base">
            주님의 이름으로 환영하고 축복합니다. 본 교적부는 <b>주민등록번호를 수집하지 않으며</b>, 작성하신 정보는
            로그인한 본인과 교회 관리자만 볼 수 있도록 보호됩니다. <span className="font-semibold text-accent-300">(* 표시는 필수 항목)</span>
          </p>
          <ol className="mt-5 grid gap-2 text-xs text-brand-50 sm:grid-cols-4 sm:text-sm">
            <li className="rounded-xl bg-white/10 px-3 py-2">
              <b className="text-white">① 온라인 등록</b> → 임시 등록
            </li>
            <li className="rounded-xl bg-white/10 px-3 py-2">
              <b className="text-white">② 새가족 교육</b> (3주)
            </li>
            <li className="rounded-xl bg-white/10 px-3 py-2">
              <b className="text-white">③ 정식 등록</b> 교인
            </li>
            <li className="rounded-xl bg-white/10 px-3 py-2">
              <b className="text-white">④ 셀 편성</b> (상담 후)
            </li>
          </ol>
        </section>
        {!complete && providers.length > 0 && (
          <section className="mt-6 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-gray-900">간편하게 시작하기</h2>
            <p className="mt-1 text-sm text-gray-500">
              카카오·네이버·구글 계정으로 계속하면 이메일·비밀번호 없이 가입되고, 다음 화면에서 교적카드만 작성하면 됩니다.
            </p>
            <div className="mt-4 max-w-sm">
              <SocialLogin providers={providers} next="/pending" />
            </div>
            <p className="mt-5 border-t border-gray-100 pt-4 text-sm text-gray-500">또는 아래에서 이메일로 가입하세요.</p>
          </section>
        )}
        <SignupForm cells={cells} complete={complete} />
      </Container>
    </div>
  );
}
