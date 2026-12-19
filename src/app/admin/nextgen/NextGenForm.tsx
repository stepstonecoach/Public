"use client";

import { useActionState } from "react";
import { NEXTGEN_MOMENTS, type NextGenCardRow } from "@/data/nextGen";
import { saveNextGen } from "@/lib/actions/nextGen";

const input = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2";

/** '다음세대와 함께' 카드 입력 — 오렌지 카드 윗부분 형식 */
export default function NextGenForm({ init }: { init?: NextGenCardRow }) {
  const [state, action, pending] = useActionState(saveNextGen, null);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
      {init && <input type="hidden" name="old_date" value={init.sermon_date} />}
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">주일 날짜 *</span>
          <input type="date" name="sermon_date" required defaultValue={init?.sermon_date} className={input} />
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">설교 제목 *</span>
          <input name="sermon_title" required defaultValue={init?.sermon_title} placeholder="예: 건강한 교회의 본질을 위하여" className={input} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">주제 *</span>
          <input name="theme" required defaultValue={init?.theme} className={input} />
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">주제 본문</span>
          <input name="theme_ref" defaultValue={init?.theme_ref} placeholder="예: 행 6:1-7" className={input} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">요절 (개역개정)</span>
          <textarea name="verse" rows={2} defaultValue={init?.verse} className={input} />
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-gray-700">요절 장절</span>
          <input name="verse_ref" defaultValue={init?.verse_ref} placeholder="예: 행 6:7" className={input} />
        </label>
      </div>
      <fieldset className="space-y-2 rounded-xl bg-brand-50/60 p-3">
        <legend className="px-1 text-sm font-bold text-brand-800">매일 매일 자녀를 축복하세요 (네 칸, 따옴표 없이)</legend>
        {NEXTGEN_MOMENTS.map((m) => (
          <label key={m.key} className="block text-sm">
            <span className="font-semibold text-gray-700">{m.when}</span> <span className="text-xs text-gray-500">— {m.guide}</span>
            <input name={m.key} defaultValue={init?.[m.key]} className={input} />
          </label>
        ))}
      </fieldset>
      <label className="block text-sm">
        <span className="font-semibold text-gray-700">설교 영상 (선택)</span>
        <input name="video_id" defaultValue={init?.video_id ?? ""} placeholder="비워 두면 그날 주일 설교 영상을 자동으로 찾아 목록 썸네일에 씀" className={input} />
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
