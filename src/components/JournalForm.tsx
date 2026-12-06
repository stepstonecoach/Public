"use client";

import { useActionState } from "react";
import { saveJournal } from "@/lib/actions/journal";
import { Button, Notice, Textarea } from "@/components/ui";

export default function JournalForm({ date, initialBody }: { date: string; initialBody: string }) {
  const [state, action, pending] = useActionState(saveJournal, null);

  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="date" value={date} />
      <Textarea
        key={date}
        name="body"
        rows={10}
        defaultValue={initialBody}
        placeholder={"오늘 말씀을 통해 깨달은 것, 붙들고 싶은 구절, 삶에 적용할 것, 기도 제목을 적어 보세요."}
        className="leading-7"
      />
      <div className="flex items-center justify-end gap-3">
        <div className="flex-1">
          <Notice state={state} />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : "저장"}
        </Button>
      </div>
    </form>
  );
}
