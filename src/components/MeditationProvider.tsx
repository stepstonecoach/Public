"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import MeditationPanel from "@/components/MeditationPanel";
import { useToast } from "@/components/Toast";
import { loadDraft, REOPEN_PARAM, type MeditationDraft } from "@/lib/meditationDraft";
import { todayKST } from "@/lib/meditations";

type OpenNewOptions = {
  date?: string;
  passage?: string;
  /** 첫 화면에서 저절로 뜬 경우: [오늘 하루 보지 않기] 표시 */
  onHideToday?: () => void;
  /** 창이 닫힐 때 (저장 후 닫힘 포함) */
  onClosed?: () => void;
  /** 로그인하고 돌아왔을 때: 날짜와 상관없이 쓰던 글 이어서 */
  resume?: boolean;
};

type Ctx = {
  /** 새 묵상 쓰기 */
  openNew: (opts?: OpenNewOptions) => void;
  /** 기존 묵상 수정 */
  openEdit: (draft: MeditationDraft) => void;
  /** 화면 아래 안내 메시지 */
  notify: (message: string, ok?: boolean) => void;
};

const MeditationContext = createContext<Ctx | null>(null);

export function useMeditation(): Ctx {
  const ctx = useContext(MeditationContext);
  if (!ctx) throw new Error("useMeditation 은 MeditationProvider 안에서만 쓸 수 있습니다.");
  return ctx;
}

const EMPTY: MeditationDraft = { date: "", passage: "", content: "", prayer: "", isPublic: true };

/** 사이트 전체에 묵상 패널 하나를 두고, 어느 버튼에서든 열 수 있게 함 */
export default function MeditationProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState<MeditationDraft>(EMPTY);
  const [hideToday, setHideToday] = useState<(() => void) | null>(null);
  const onClosedRef = useRef<(() => void) | null>(null);
  const { toast, show } = useToast();

  const openNew = useCallback((opts: OpenNewOptions = {}) => {
    setHideToday(() => opts.onHideToday ?? null);
    onClosedRef.current = opts.onClosed ?? null;
    // 열려는 날짜(없으면 오늘)와 같은 날의 임시 저장 글만 이어서 씀 — 다른 날 것이면 새로 시작
    const saved = loadDraft();
    const date = opts.resume && saved?.date ? saved.date : opts.date || todayKST();
    const same = saved && !saved.id && saved.date === date;
    setInitial(
      same
        ? { ...saved, passage: saved.passage || opts.passage || "" }
        : {
            date,
            passage: opts.passage ?? "",
            content: "",
            prayer: "",
            isPublic: true, // 기본: 성도들과 나누기 (끌 수 있음)
          },
    );
    setOpen(true);
  }, []);

  const openEdit = useCallback((draft: MeditationDraft) => {
    setHideToday(null);
    onClosedRef.current = null;
    setInitial(loadDraft(draft.id) ?? draft);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    const cb = onClosedRef.current;
    onClosedRef.current = null;
    cb?.();
  }, []);

  // 로그인하고 돌아왔으면 (?meditate=1) 패널을 다시 열기
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get(REOPEN_PARAM) === "1") {
      url.searchParams.delete(REOPEN_PARAM);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      openNew({ resume: true });
    }
  }, [openNew]);

  const value = useMemo(() => ({ openNew, openEdit, notify: show }), [openNew, openEdit, show]);

  return (
    <MeditationContext.Provider value={value}>
      {children}
      <MeditationPanel
        open={open}
        initial={initial}
        onHideToday={
          hideToday
            ? () => {
                hideToday();
                close();
              }
            : undefined
        }
        onClose={close}
        onSaved={(m) => show(m, true)}
        onError={(m) => show(m, false)}
      />
      {toast}
    </MeditationContext.Provider>
  );
}
