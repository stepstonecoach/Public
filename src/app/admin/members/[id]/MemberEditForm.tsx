"use client";

import { useActionState } from "react";
import { updateMember } from "@/lib/actions/admin";
import { Button, Field, Input, Notice, Select, Textarea } from "@/components/ui";
import { BAPTISM, DISTRICTS, GENDERS, POSITIONS } from "@/data/memberFields";
import type { Profile } from "@/lib/types";

export default function MemberEditForm({ member: m }: { member: Profile }) {
  const [state, action, pending] = useActionState(updateMember, null);

  return (
    <form action={action} className="mt-8 space-y-6">
      <input type="hidden" name="id" value={m.id} />

      <div className="grid gap-4 rounded-2xl bg-brand-50 p-4 sm:grid-cols-2">
        <Field label="상태">
          <select name="status" defaultValue={m.status} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2">
            <option value="pending">승인 대기</option>
            <option value="approved">승인</option>
            <option value="rejected">반려</option>
          </select>
        </Field>
        <Field label="권한" hint="관리자는 성도 관리와 본문·해설 작성이 가능합니다">
          <select name="role" defaultValue={m.role} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2">
            <option value="member">성도</option>
            <option value="admin">관리자</option>
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="이름" required>
          <Input name="name" defaultValue={m.name} required />
        </Field>
        <Field label="휴대폰">
          <Input name="phone" defaultValue={m.phone ?? ""} />
        </Field>
        <Field label="생년월일">
          <Input name="birth_date" type="date" defaultValue={m.birth_date ?? ""} />
        </Field>
        <Field label="성별">
          <Select name="gender" options={GENDERS} defaultValue={m.gender ?? ""} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="주소">
            <Input name="address" defaultValue={m.address ?? ""} />
          </Field>
        </div>
        <Field label="교구/구역">
          <Select name="district" options={withCurrent(DISTRICTS, m.district)} defaultValue={m.district ?? ""} />
        </Field>
        <Field label="직분">
          <Select name="position" options={withCurrent(POSITIONS, m.position)} defaultValue={m.position ?? ""} />
        </Field>
        <Field label="신급">
          <Select name="baptism" options={withCurrent(BAPTISM, m.baptism)} defaultValue={m.baptism ?? ""} />
        </Field>
        <Field label="교회 등록일">
          <Input name="registered_at" type="date" defaultValue={m.registered_at ?? ""} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="가족 관계">
            <Textarea name="family_note" rows={2} defaultValue={m.family_note ?? ""} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="관리자 메모" hint="성도 본인에게는 보이지 않습니다">
            <Textarea name="memo" rows={3} defaultValue={m.memo ?? ""} />
          </Field>
        </div>
      </div>

      <Notice state={state} />
      <Button type="submit" disabled={pending}>
        {pending ? "저장 중…" : "저장"}
      </Button>
    </form>
  );
}

/** 목록에 없는 기존 값도 선택지에 유지 */
function withCurrent(list: readonly string[], current: string | null): string[] {
  return current && !list.includes(current) ? [...list, current] : [...list];
}
