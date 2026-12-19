"use client";

import { useActionState } from "react";
import { savePrayerTopic } from "@/lib/actions/prayers";

type Init = { week_start?: string; period?: string; items?: string[]; video_id?: string | null };

/** 중보기도제목 입력 — 한 줄에 기도제목 하나 */
export default function PrayerForm({ init }: { init?: Init }) {
  const [state, action, pending] = useActionState(savePrayerTopic, null);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
      {init?.week_start && <input type="hidden" name="old_week" value={init.week_start} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">그 주 날짜 *</span>
          <input type="date" name="date" required defaultValue={init?.week_start} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          <span className="mt-0.5 block text-xs text-gray-400">그 주 아무 날이나 (월요일 기준으로 묶음)</span>
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">기간 표기</span>
          <input name="period" defaultValue={init?.period} placeholder="예: 2026.12.15-18." className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">기도회 영상 (선택)</span>
          <input name="video_id" defaultValue={init?.video_id ?? ""} placeholder="유튜브 주소 또는 영상 id" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </label>
      </div>
      <label className="block text-sm">
        <span className="font-semibold text-gray-700">기도제목 * (한 줄에 하나, 번호는 자동)</span>
        <textarea name="items" required rows={7} defaultValue={init?.items?.join("\n")} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 leading-7" />
      </label>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
          {pending ? "저장 중…" : "저장"}
        </button>
        {state && !state.ok && <span className="text-sm text-red-600">{state.message}</span>}
      </div>
    </form>
  );
}
