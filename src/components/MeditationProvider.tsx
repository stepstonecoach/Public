"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import MeditationPanel from "@/components/MeditationPanel";
import { useToast } from "@/components/Toast";
import { church } from "@/data/church";
import { loadDraft, openScripturePopup, REOPEN_PARAM, type MeditationDraft } from "@/lib/meditationDraft";
import { todayKST } from "@/lib/meditations";

type OpenNewOptions = {
  date?: string;
  passage?: string;
  /** 패널과 함께 성서유니온 오늘의 본문을 팝업으로 열지 (클릭 이벤트 안에서만 동작) */
  withScripture?: boolean;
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

const EMPTY: MeditationDraft = { date: "", passage: "", content: "", prayer: "", isPublic: false };

/** 사이트 전체에 묵상 패널 하나를 두고, 어느 버튼에서든 열 수 있게 함 */
export default function MeditationProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [initial, setInitial] = useState<MeditationDraft>(EMPTY);
  const [scriptureBlocked, setScriptureBlocked] = useState(false);
  const { toast, show } = useToast();

  const openNew = useCallback((opts: OpenNewOptions = {}) => {
    // 팝업은 클릭 직후에 열어야 브라우저가 막지 않음
    setScriptureBlocked(opts.withScripture ? !openScripturePopup(church.suUrl) : false);
    const saved = loadDraft();
    setInitial(
      saved ?? {
        date: opts.date ?? todayKST(),
        passage: opts.passage ?? "",
        content: "",
        prayer: "",
        isPublic: false,
      },
    );
    setOpen(true);
  }, []);

  const openEdit = useCallback((draft: MeditationDraft) => {
    setScriptureBlocked(false);
    setInitial(loadDraft(draft.id) ?? draft);
    setOpen(true);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  // 로그인하고 돌아왔으면 (?meditate=1) 패널을 다시 열기
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get(REOPEN_PARAM) === "1") {
      url.searchParams.delete(REOPEN_PARAM);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      openNew();
    }
  }, [openNew]);

  const value = useMemo(() => ({ openNew, openEdit, notify: show }), [openNew, openEdit, show]);

  return (
    <MeditationContext.Provider value={value}>
      {children}
      <MeditationPanel
        open={open}
        initial={initial}
        scriptureBlocked={scriptureBlocked}
        onClose={close}
        onSaved={(m) => show(m, true)}
        onError={(m) => show(m, false)}
      />
      {toast}
    </MeditationContext.Provider>
  );
}
