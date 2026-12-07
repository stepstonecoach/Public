import type { Metadata } from "next";
import Container from "@/components/Container";
import { church } from "@/data/church";
import { getActiveCellNames } from "@/lib/cells";
import SignupForm from "./SignupForm";

export const metadata: Metadata = { title: "성도 등록 (온라인 교적카드)" };

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const cells = await getActiveCellNames();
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
        <SignupForm cells={cells} />
      </Container>
    </div>
  );
}
