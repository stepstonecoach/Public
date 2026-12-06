"use client";

import { useActionState } from "react";
import { saveCommentary, saveReading } from "@/lib/actions/admin";
import { Button, Field, Input, Notice, Textarea } from "@/components/ui";
import type { DailyReading } from "@/lib/types";

export function ReadingForm({ date, reading }: { date: string; reading: DailyReading | null }) {
  const [state, action, pending] = useActionState(saveReading, null);
  return (
    <form action={action} className="mt-8 space-y-4 rounded-2xl border border-gray-200 p-5">
      <h2 className="font-bold text-gray-900">본문</h2>
      <input type="hidden" name="reading_date" value={date} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="본문 범위" required hint="매일성경 읽기표 기준, 예: 시편 23:1-6">
          <Input name="reference" defaultValue={reading?.reference ?? ""} required />
        </Field>
        <Field label="제목 (선택)">
          <Input name="title" defaultValue={reading?.title ?? ""} />
        </Field>
      </div>
      <Field label="본문 내용 (개역개정)" hint="절 번호와 함께 붙여넣으세요. 줄바꿈이 그대로 표시됩니다.">
        <Textarea name="scripture" rows={14} defaultValue={reading?.scripture ?? ""} className="leading-7" />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : "본문 저장"}
        </Button>
        <div className="flex-1">
          <Notice state={state} />
        </div>
      </div>
    </form>
  );
}

export function CommentaryForm({ date, body }: { date: string; body: string }) {
  const [state, action, pending] = useActionState(saveCommentary, null);
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-accent-300 bg-accent-100/30 p-5">
      <h2 className="font-bold text-gray-900">담임목사 해설</h2>
      <input type="hidden" name="reading_date" value={date} />
      <Textarea name="body" rows={14} defaultValue={body} className="leading-7" placeholder="성도들이 '해설보기'를 눌렀을 때 보일 내용입니다. 비워서 저장하면 해설이 삭제됩니다." />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : "해설 저장"}
        </Button>
        <div className="flex-1">
          <Notice state={state} />
        </div>
      </div>
    </form>
  );
}
