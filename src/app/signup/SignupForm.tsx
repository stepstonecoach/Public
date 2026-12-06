"use client";

import { useActionState } from "react";
import { signup } from "@/lib/actions/auth";
import { Button, Field, Input, Notice, Select, Textarea } from "@/components/ui";
import { BAPTISM, DISTRICTS, GENDERS, POSITIONS, PRIVACY_TEXT } from "@/data/memberFields";

export default function SignupForm() {
  const [state, action, pending] = useActionState(signup, null);

  return (
    <form action={action} className="mt-8 space-y-8">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold text-gray-900">계정 정보</legend>
        <Field label="이메일" required>
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <div className="hidden sm:block" />
        <Field label="비밀번호" required hint="8자 이상">
          <Input name="password" type="password" autoComplete="new-password" minLength={8} required />
        </Field>
        <Field label="비밀번호 확인" required>
          <Input name="passwordConfirm" type="password" autoComplete="new-password" minLength={8} required />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold text-gray-900">성도 정보</legend>
        <Field label="이름" required>
          <Input name="name" autoComplete="name" required />
        </Field>
        <Field label="휴대폰" required>
          <Input name="phone" type="tel" placeholder="010-0000-0000" autoComplete="tel" required />
        </Field>
        <Field label="생년월일">
          <Input name="birth_date" type="date" />
        </Field>
        <Field label="성별">
          <Select name="gender" options={GENDERS} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="주소">
            <Input name="address" autoComplete="street-address" />
          </Field>
        </div>
        <Field label="교구/구역">
          <Select name="district" options={DISTRICTS} />
        </Field>
        <Field label="직분">
          <Select name="position" options={POSITIONS} />
        </Field>
        <Field label="신급">
          <Select name="baptism" options={BAPTISM} />
        </Field>
        <Field label="교회 등록일" hint="모르시면 비워 두세요">
          <Input name="registered_at" type="date" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="가족 관계" hint="예: 배우자 홍길순, 자녀 홍철수(초3)">
            <Textarea name="family_note" rows={2} />
          </Field>
        </div>
      </fieldset>

      <div className="rounded-xl border border-gray-200 p-4">
        <pre className="whitespace-pre-wrap font-sans text-xs leading-6 text-gray-600">{PRIVACY_TEXT}</pre>
        <label className="mt-3 flex items-center gap-2 text-sm font-medium text-gray-800">
          <input type="checkbox" name="privacy" className="h-4 w-4 accent-brand-600" required />
          개인정보 수집·이용에 동의합니다. (필수)
        </label>
      </div>

      <Notice state={state} />
      <Button type="submit" disabled={pending} className="w-full py-3">
        {pending ? "신청 중…" : "등록 신청"}
      </Button>
    </form>
  );
}
