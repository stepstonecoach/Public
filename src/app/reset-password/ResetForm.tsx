"use client";

import { useActionState } from "react";
import Link from "next/link";
import { updatePassword } from "@/lib/actions/auth";
import { Button, Field, Input, Notice } from "@/components/ui";

export default function ResetForm() {
  const [state, action, pending] = useActionState(updatePassword, null);
  if (state?.ok) {
    return (
      <div className="mt-8 space-y-4">
        <Notice state={state} />
        <Link href="/meditation" className="block rounded-lg bg-brand-600 px-4 py-3 text-center font-semibold text-white hover:bg-brand-700">
          매일묵상으로 가기
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="mt-8 space-y-4">
      <Field label="새 비밀번호 (8자 이상)">
        <Input name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Field label="새 비밀번호 확인">
        <Input name="passwordConfirm" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Notice state={state} />
      <Button type="submit" disabled={pending} className="w-full py-3">
        {pending ? "저장 중…" : "비밀번호 바꾸기"}
      </Button>
    </form>
  );
}
