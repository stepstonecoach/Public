"use client";

import { useActionState } from "react";
import Link from "next/link";
import { passwordResetEnabled } from "@/data/church";
import { login } from "@/lib/actions/auth";
import { Button, Field, Input, Notice } from "@/components/ui";

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="next" value={next} />
      <Field label="이메일">
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="비밀번호">
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      {passwordResetEnabled && (
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="text-gray-500 hover:text-brand-700 hover:underline">
            비밀번호를 잊으셨나요?
          </Link>
        </p>
      )}
      <Notice state={state} />
      <Button type="submit" disabled={pending} className="w-full py-3">
        {pending ? "로그인 중…" : "로그인"}
      </Button>
    </form>
  );
}
