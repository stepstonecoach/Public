"use client";

import { useActionState } from "react";
import { importReadings } from "@/lib/actions/admin";
import { Button, Notice, Textarea } from "@/components/ui";

/** 매일성경 읽기표를 한 번에 붙여넣기 */
export default function ImportForm() {
  const [state, action, pending] = useActionState(importReadings, null);
  return (
    <form action={action} className="mt-10 rounded-2xl border border-gray-200 p-5">
      <h2 className="font-bold text-gray-900">읽기표 일괄 등록</h2>
      <p className="mt-1 text-sm text-gray-500">
        한 줄에 하루씩 <code className="rounded bg-gray-100 px-1">날짜 본문범위</code> 형식으로 붙여넣으세요. 엑셀에서 두 열을 복사해 붙여넣어도 됩니다.
        이미 입력된 본문 내용과 해설은 그대로 유지됩니다.
      </p>
      <Textarea
        name="lines"
        rows={6}
        className="mt-3 font-mono text-sm"
        placeholder={"2027-01-01\t창세기 1:1-13\n2027-01-02\t창세기 1:14-25"}
      />
      <div className="mt-3 flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "등록 중…" : "일괄 등록"}
        </Button>
        <div className="flex-1">
          <Notice state={state} />
        </div>
      </div>
    </form>
  );
}
