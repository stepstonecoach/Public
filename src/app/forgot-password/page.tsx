import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import { passwordResetEnabled } from "@/data/church";
import ForgotForm from "./ForgotForm";

export const metadata: Metadata = { title: "비밀번호 찾기" };

export default function ForgotPasswordPage() {
  return (
    <Container className="mt-16 max-w-md">
      <h1 className="text-2xl font-bold text-gray-900">비밀번호 찾기</h1>
      <p className="mt-2 text-sm text-gray-600">
        가입할 때 쓴 이메일을 적으면 비밀번호를 새로 정하는 링크를 메일로 보내 드립니다.
      </p>
      {passwordResetEnabled ? (
        <ForgotForm />
      ) : (
        <p className="mt-6 rounded-lg bg-accent-100 px-3 py-2 text-sm text-accent-700">
          비밀번호 찾기 메일 기능을 준비하고 있습니다. 비밀번호를 잊으셨다면 교회 사무실에 문의해 주세요.
        </p>
      )}
      <p className="mt-4 text-xs text-gray-500">
        카카오·네이버·구글로 가입하셨다면 비밀번호 없이 해당 버튼으로 로그인하세요.
      </p>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          ← 로그인으로 돌아가기
        </Link>
      </p>
    </Container>
  );
}
