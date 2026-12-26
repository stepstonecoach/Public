"use client";

import { useActionState, useEffect, useRef } from "react";
import { addVideo } from "@/lib/actions/videos";
import { Button, Field, Input, Notice, inputClass } from "@/components/ui";

/** 유튜브 주소로 영상 직접 추가 — 절기·특별 영상 등 (빈 칸은 유튜브 제목에서 채움) */
export default function AddVideoForm() {
  const [state, action, pending] = useActionState(addVideo, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4 rounded-2xl border border-brand-100 bg-brand-50/40 p-4 sm:p-5">
      <div>
        <h2 className="font-bold text-gray-900">유튜브 주소로 영상 추가</h2>
        <p className="mt-0.5 text-sm text-gray-600">
          성탄절·송구영신·고난주간처럼 주일·기도회가 아닌 영상을 직접 넣습니다. 주소만 넣으면 제목·본문·설교자·날짜는 유튜브 제목에서 채웁니다.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Field label="유튜브 주소" required>
          <Input name="url" required placeholder="https://www.youtube.com/watch?v=… 또는 https://youtu.be/…" inputMode="url" />
        </Field>
        <Field label="구분">
          <select name="kind" defaultValue="special" className={inputClass}>
            <option value="special">절기·특별 영상</option>
            <option value="sermon">주일 설교</option>
            <option value="prayer">기도회</option>
          </select>
        </Field>
      </div>
      <details className="rounded-xl bg-white/70 px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium text-gray-700">직접 적기 (비우면 유튜브 제목에서 자동)</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="날짜">
            <Input name="video_date" type="date" />
          </Field>
          <Field label="예배 이름">
            <Input name="service" maxLength={60} placeholder="예: 성탄절 예배, 송구영신 예배" />
          </Field>
          <Field label="제목">
            <Input name="title" maxLength={200} />
          </Field>
          <Field label="본문">
            <Input name="scripture" maxLength={200} placeholder="예: 누가복음 2:1-20" />
          </Field>
          <Field label="설교자">
            <Input name="preacher" maxLength={60} />
          </Field>
        </div>
      </details>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "추가하는 중…" : "영상 추가"}
        </Button>
        <Notice state={state} />
      </div>
    </form>
  );
}
