"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addMission, saveMissionPrayer } from "@/lib/actions/admin";
import { Button, Notice, inputClass } from "@/components/ui";
import type { Mission } from "@/lib/types";

export function MissionPrayerForm({ mission: m }: { mission: Mission }) {
  const [state, action, pending] = useActionState(saveMissionPrayer, null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={m.id} />
      <input name="name" defaultValue={m.name} required maxLength={40} aria-label="선교지 이름" className={`${inputClass} text-lg font-bold`} />
      <textarea
        name="prayer"
        defaultValue={m.prayer}
        rows={5}
        maxLength={5000}
        placeholder={"예)\n1. 선교사 가정의 건강과 안전을 위해\n2. 현지 성도들의 말씀 모임이 깊어지도록"}
        aria-label={`${m.name} 기도제목`}
        className={`${inputClass} leading-7`}
      />
      <label className="block text-sm font-semibold text-gray-700">
        협력선교사 페이지 소개 글 <span className="font-normal text-gray-500">(승인 성도에게만 보임 · 비우면 누구나 보는 기본 소개)</span>
        <textarea
          name="intro"
          defaultValue={m.intro ?? ""}
          rows={5}
          maxLength={3000}
          placeholder="선교지 이야기와 사역 소개 (문단은 빈 줄로 나눔). 실제 나라 이름이 들어가도 승인 성도에게만 보입니다."
          className={`${inputClass} mt-1 font-normal leading-7`}
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : "저장"}
        </Button>
        <Link
          href={`/admin/missions/${m.id}/letters`}
          className="rounded-lg border border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50"
        >
          기도편지 업로드
        </Link>
        <Notice state={state} />
      </div>
    </form>
  );
}

export function AddMissionForm() {
  const [state, action, pending] = useActionState(addMission, null);
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      router.refresh();
    }
  }, [state, router]);
  return (
    <form ref={ref} action={action} className="mt-8 rounded-2xl border border-dashed border-gray-300 p-4">
      <label htmlFor="new-mission" className="mb-1 block text-sm font-semibold text-gray-800">
        새 협력선교지 추가
      </label>
      <div className="flex gap-2">
        <input id="new-mission" name="name" required maxLength={40} placeholder="예: 몽골" className={inputClass} />
        <Button type="submit" disabled={pending} className="shrink-0">
          {pending ? "추가 중…" : "추가"}
        </Button>
      </div>
      <div className="mt-2">
        <Notice state={state} />
      </div>
    </form>
  );
}
