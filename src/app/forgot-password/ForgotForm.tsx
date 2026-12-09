"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/lib/actions/auth";
import { Button, Field, Input, Notice } from "@/components/ui";

export default function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  return (
    <form action={action} className="mt-8 space-y-4">
      <Field label="이메일">
        <Input name="email" type="email" autoComplete="email" required />
      </Field>
      <Notice state={state} />
      <Button type="submit" disabled={pending || !!state?.ok} className="w-full py-3">
        {pending ? "보내는 중…" : state?.ok ? "메일을 보냈습니다" : "재설정 메일 보내기"}
      </Button>
    </form>
  );
}
