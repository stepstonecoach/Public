"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyTalentSummary } from "@/lib/actions/talents";
import type { TalentSummary } from "@/lib/talents";
import { TalentIcon } from "@/components/TalentPopup";

/** 첫 화면 '1년 성경일독' 버튼 — 승인 성도는 진도와 올해 달란트가 보임 (첫 화면은 캐시되므로 브라우저에서 불러옴) */
export default function HomeReadingCard() {
  const [s, setS] = useState<TalentSummary | null>(null);

  useEffect(() => {
    let alive = true;
    getMyTalentSummary()
      .then((r) => alive && setS(r))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const pct = s ? Math.round((s.reading / s.planTotal) * 100) : 0;

  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
      <Link
        href="/reading"
        className="flex items-center gap-4 rounded-2xl border-2 border-leaf-500 bg-white p-4 shadow-sm shadow-leaf-700/10 hover:bg-leaf-100/40 sm:p-5"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-leaf-100 text-leaf-700 sm:h-14 sm:w-14">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z" />
            <path d="M12 6v13.5M15 11l1.5 1.5L19.5 9" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-extrabold text-gray-900">1년 성경일독</span>
          <span className="block text-sm text-gray-600">읽은 본문을 체크하면 1달란트씩!</span>
          {s && (
            <>
              <span className="mt-2 block h-2 overflow-hidden rounded-full bg-leaf-100">
                <span className="block h-full rounded-full bg-leaf-500" style={{ width: `${pct}%` }} />
              </span>
              <span className="mt-1 block text-xs font-bold text-leaf-700">
                {s.reading} / {s.planTotal} 본문 · {pct}%
              </span>
            </>
          )}
        </span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-gray-400" aria-hidden>
          <path d="M9 6l6 6-6 6" />
        </svg>
      </Link>
      {s && (
        <Link
          href="/talents"
          className="flex items-center justify-center gap-2 rounded-2xl bg-accent-100 px-5 py-3 font-bold text-accent-700 hover:bg-accent-300/40 sm:flex-col sm:gap-1"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-500 text-white">
            <TalentIcon size={22} />
          </span>
          <span className="text-sm">올해 달란트</span>
          <span className="text-2xl font-extrabold">{s.total}</span>
        </Link>
      )}
    </div>
  );
}
