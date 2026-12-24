"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export type TalentEvent = {
  what: string; // "레 1-4장 읽음", "12월 22일 묵상 노트를 남겼어요"
  total: number; // 누적(올해) 달란트
  statLabel: string; // "읽은 본문" / "묵상 노트"
  statValue: string; // "33 / 365" / "6일"
  tone: "leaf" | "brand";
};

const EVENT = "grace:talent";

/** 어디서든 '+1 달란트 적립' 팝업을 띄움 */
export function showTalentPopup(e: TalentEvent) {
  window.dispatchEvent(new CustomEvent<TalentEvent>(EVENT, { detail: e }));
}

/** 달란트 표시 — 빛나는 십자가 (주황 동그라미 안에 흰색으로 씀) */
export const TalentIcon = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    {/* 십자가: 세로가 더 긴 라틴 십자가, 끝은 둥글게 */}
    <rect x="10.1" y="3.2" width="3.8" height="17.6" rx="1.4" />
    <rect x="5.2" y="7.4" width="13.6" height="3.8" rx="1.4" />
    {/* 빛: 오른쪽 위 반짝임 */}
    <path d="M19.4 2.2l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55z" opacity="0.9" />
  </svg>
);

export default function TalentPopup() {
  const [ev, setEv] = useState<TalentEvent | null>(null);

  useEffect(() => {
    const on = (e: Event) => setEv((e as CustomEvent<TalentEvent>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  useEffect(() => {
    if (!ev) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setEv(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ev]);

  if (!ev) return null;
  const stat = ev.tone === "leaf" ? "bg-leaf-100 text-leaf-700" : "bg-brand-50 text-brand-800";

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-6" onClick={() => setEv(null)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="talent-title"
        onClick={(e) => e.stopPropagation()}
        className="talent-pop w-full max-w-xs rounded-3xl bg-white px-6 pb-5 pt-7 text-center shadow-2xl"
      >
        <div className="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-accent-500 text-white shadow-lg shadow-accent-500/30">
          <TalentIcon />
        </div>
        <h2 id="talent-title" className="mt-3.5 text-[1.4rem] font-extrabold text-accent-700">
          +1 달란트 적립!
        </h2>
        <p className="mt-1.5 text-[0.95rem] text-gray-700">{ev.what}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-accent-100 px-2 py-3 text-accent-700">
            <div className="text-xs">올해 달란트</div>
            <div className="text-2xl font-extrabold">{ev.total}</div>
          </div>
          <div className={`rounded-2xl px-2 py-3 ${stat}`}>
            <div className="text-xs">{ev.statLabel}</div>
            <div className="text-2xl font-extrabold">{ev.statValue}</div>
          </div>
        </div>
        <button
          type="button"
          autoFocus
          onClick={() => setEv(null)}
          className="mt-4 w-full rounded-2xl bg-brand-700 py-3.5 font-bold text-white hover:bg-brand-800"
        >
          확인
        </button>
        <Link href="/talents" onClick={() => setEv(null)} className="mt-2 inline-block text-sm text-brand-700 hover:underline">
          내 달란트 보기
        </Link>
      </div>
    </div>
  );
}
