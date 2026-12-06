import type { Metadata } from "next";
import Container from "@/components/Container";
import SignupForm from "./SignupForm";

export const metadata: Metadata = { title: "성도 등록 신청" };

export default function SignupPage() {
  return (
    <Container className="mt-12 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">성도 등록 신청</h1>
      <ol className="mt-4 grid gap-2 text-sm text-gray-600 sm:grid-cols-3">
        <li className="rounded-lg bg-brand-50 px-3 py-2">① 정보 입력 후 신청</li>
        <li className="rounded-lg bg-brand-50 px-3 py-2">② 이메일 인증 링크 클릭</li>
        <li className="rounded-lg bg-brand-50 px-3 py-2">③ 교회 확인 후 승인되면 이용</li>
      </ol>
      <SignupForm />
    </Container>
  );
}
