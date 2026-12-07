"use client";

import { useCallback, useEffect, useState } from "react";
import MeditationPanel from "@/components/MeditationPanel";
import { useToast } from "@/components/Toast";
import { loadDraft, REOPEN_PARAM, type MeditationDraft } from "@/lib/meditationDraft";
import { todayKST } from "@/lib/meditations";

type Props = {
  /** 미리 채울 날짜 (기본: 오늘) */
  date?: string;
  /** 미리 채울 본문 제목 (예: 등록된 오늘의 본문 범위) */
  passage?: string;
  label?: string;
  className?: string;
};

/** [오늘의 말씀 묵상하기] 버튼 + 오른쪽 묵상 패널 */
export default function MeditateButton({ date, passage, label = "오늘의 말씀 묵상하기", className }: Props) {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState<MeditationDraft>(() => ({
    date: date ?? "",
    passage: passage ?? "",
    content: "",
    prayer: "",
    isPublic: false,
  }));
  const { toast, show } = useToast();
  const close = useCallback(() => setOpen(false), []);

  const openPanel = useCallback(() => {
    // 임시 저장된 새 글이 있으면 이어 쓰기, 없으면 기본값
    const saved = loadDraft();
    setInitial(
      saved ?? { date: date ?? todayKST(), passage: passage ?? "", content: "", prayer: "", isPublic: false },
    );
    setOpen(true);
  }, [date, passage]);

  // 로그인하고 돌아왔으면 (?meditate=1) 패널을 다시 열기
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get(REOPEN_PARAM) === "1") {
      url.searchParams.delete(REOPEN_PARAM);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      openPanel();
    }
  }, [openPanel]);

  return (
    <>
      <button
        type="button"
        onClick={openPanel}
        className={
          className ??
          "inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white shadow-sm hover:bg-brand-700"
        }
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
        </svg>
        {label}
      </button>
      <MeditationPanel
        open={open}
        initial={initial}
        onClose={close}
        onSaved={(m) => show(m, true)}
        onError={(m) => show(m, false)}
      />
      {toast}
    </>
  );
}
