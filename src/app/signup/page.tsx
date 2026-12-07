import type { Metadata } from "next";
import Container from "@/components/Container";
import SignupForm from "./SignupForm";

export const metadata: Metadata = { title: "성도 등록 신청" };

export default function SignupPage() {
  return (
    <Container className="mt-12 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">성도 등록 신청</h1>
      <p className="mt-3 text-gray-600">그레이스교회를 방문하신 여러분을 주님의 이름으로 축복합니다.</p>
      <ol className="mt-5 grid gap-2 text-sm text-gray-700 sm:grid-cols-2 lg:grid-cols-4">
        <li className="rounded-lg bg-brand-50 px-3 py-3">
          <b className="block text-brand-800">① 온라인 등록</b>이 양식을 제출하면 <b>임시 등록</b>이 됩니다.
        </li>
        <li className="rounded-lg bg-brand-50 px-3 py-3">
          <b className="block text-brand-800">② 새가족 교육</b>가능한 일정에 새가족반(3주) 교육을 받습니다.
        </li>
        <li className="rounded-lg bg-brand-50 px-3 py-3">
          <b className="block text-brand-800">③ 정식 등록</b>교육을 수료하면 정식 등록 교인이 됩니다.
        </li>
        <li className="rounded-lg bg-brand-50 px-3 py-3">
          <b className="block text-brand-800">④ 셀 편성</b>교역자·새가족팀과 상담 후 셀처치로 편성됩니다.
        </li>
      </ol>
      <p className="mt-3 text-xs text-gray-500">
        제출 후 받은 인증 메일의 링크를 눌러 주세요. 등록에 어려움이 있으시면 새가족팀에 문의해 주세요.
      </p>
      <SignupForm />
    </Container>
  );
}
