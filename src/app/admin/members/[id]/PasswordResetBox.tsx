"use client";

import { useState, useTransition } from "react";
import { resetMemberPassword } from "@/lib/actions/admin";

/** 성도 요청 시 비밀번호 초기화 — 임시 비밀번호를 직접 알려 드림 (이메일을 모르시는 어르신 등) */
export default function PasswordResetBox({ memberId, name, isAdmin }: { memberId: string; name: string; isAdmin: boolean }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string; email?: string; password?: string } | null>(null);

  if (isAdmin) return null;

  const run = () => {
    if (!window.confirm(`${name || "이 성도"}님의 비밀번호를 새 임시 비밀번호로 바꿀까요?\n지금 쓰시던 비밀번호로는 더 이상 로그인할 수 없습니다.`)) return;
    start(async () => setResult(await resetMemberPassword(memberId)));
  };

  return (
    <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
      <h2 className="font-bold text-gray-900">비밀번호 초기화</h2>
      <p className="mt-1 text-sm text-gray-600">
        이메일 확인이 어려운 성도가 요청하실 때 씁니다. 임시 비밀번호를 만들어 화면에 한 번만 보여 드리니, 직접 알려 드리세요. 로그인하신 뒤 내 정보 › 비밀번호 바꾸기에서 새로 정하시도록 안내해 주세요.
      </p>
      {!result?.ok && (
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="mt-3 rounded-lg border border-accent-500 bg-white px-4 py-2 text-sm font-semibold text-accent-700 hover:bg-accent-100 disabled:opacity-60"
        >
          {pending ? "초기화하는 중…" : "임시 비밀번호로 초기화"}
        </button>
      )}
      {result && !result.ok && <p className="mt-2 text-sm text-red-600">{result.message}</p>}
      {result?.ok && (
        <div className="mt-3 rounded-xl bg-accent-100/60 p-4" role="status">
          <p className="text-sm font-semibold text-gray-900">아래 내용을 성도님께 알려 드리세요. (이 창을 닫으면 다시 볼 수 없습니다)</p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-gray-600">로그인 이메일</dt>
            <dd className="break-all font-bold text-gray-900">{result.email || "(이메일 없음)"}</dd>
            <dt className="text-gray-600">임시 비밀번호</dt>
            <dd className="font-mono text-2xl font-bold tracking-wider text-accent-700">{result.password}</dd>
          </dl>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(`그레이스교회 홈페이지 로그인\n이메일: ${result.email}\n임시 비밀번호: ${result.password}\n로그인 후 내 정보 › 비밀번호 바꾸기에서 새 비밀번호로 바꿔 주세요.`)}
            className="mt-3 rounded-lg bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            안내 문구 복사 (문자로 보내기)
          </button>
        </div>
      )}
    </section>
  );
}
