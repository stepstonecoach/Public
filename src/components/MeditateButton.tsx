"use client";

import { useMeditation } from "@/components/MeditationProvider";

type Props = {
  /** 미리 채울 날짜 (기본: 오늘) */
  date?: string;
  /** 미리 채울 본문 제목 */
  passage?: string;
  label?: string;
  className?: string;
  /** 누른 뒤 할 일 (예: 휴대폰 팝업 닫기) */
  onOpened?: () => void;
};

/**
 * [오늘의 말씀 묵상하기]
 * 누르면 성서유니온 오늘의 본문이 바로 열리고(PC: 왼쪽 팝업 창, 휴대폰: 새 탭),
 * 이 페이지에는 위(본문)·아래(묵상 기록)로 나뉜 묵상 창이 열립니다.
 */
export default function MeditateButton({ date, passage, label = "오늘의 말씀 묵상하기", className, onOpened }: Props) {
  const { openNew } = useMeditation();
  return (
    <button
      type="button"
      onClick={() => {
        openNew({ date, passage, withScripture: true });
        onOpened?.();
      }}
      className={
        className ??
        "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-brand-700"
      }
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
      </svg>
      {label}
    </button>
  );
}
