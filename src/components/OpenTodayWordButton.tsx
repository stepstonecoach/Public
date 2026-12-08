"use client";

import { OPEN_TODAY_WORD_EVENT } from "@/components/TodayMeditationPopup";

/** 홈 '오늘의 묵상' [전체 보기] — 오늘의 말씀 묵상 팝업을 다시 엶 */
export default function OpenTodayWordButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_TODAY_WORD_EVENT))} className={className}>
      {children}
    </button>
  );
}
