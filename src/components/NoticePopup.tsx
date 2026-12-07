"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MEDITATION_POPUP_EVENT } from "@/components/TodayMeditationPopup";

import { isPopupDay } from "@/lib/popupSchedule";
import type { Notice } from "@/lib/types";

type PopupNotice = Pick<
  Notice,
  "id" | "title" | "body" | "popup" | "popup_start" | "popup_until" | "popup_repeat" | "popup_weekdays" | "popup_monthdays" | "popup_dates"
>;

const HIDE_KEY = "grace:notice-hidden"; // {date, ids} 오늘 하루 보지 않기
const CLOSED_KEY = "grace:notice-closed"; // 이번 방문에서 닫은 공지 id 목록

const todayKST = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
const read = <T,>(store: Storage, key: string, fallback: T): T => {
  try {
    return JSON.parse(store.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
};

/** 첫 화면 공지 팝업 — '오늘의 묵상' 팝업이 닫힌 뒤에 차례로 보여 줌 */
export default function NoticePopup() {
  const [queue, setQueue] = useState<PopupNotice[]>([]);
  const [ready, setReady] = useState(false);

  // 1) 묵상 팝업이 끝나기를 기다림
  useEffect(() => {
    const w = window as unknown as { __graceMeditationPopup?: string };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const decide = (state?: string) => {
      if (state === "done") setReady(true);
      if (state === "busy") setReady(false); // 묵상 창을 열었으면 이번에는 띄우지 않음
    };
    const onEvent = (e: Event) => decide((e as CustomEvent<string>).detail);
    window.addEventListener(MEDITATION_POPUP_EVENT, onEvent);
    if (w.__graceMeditationPopup) decide(w.__graceMeditationPopup);
    else timer = setTimeout(() => !w.__graceMeditationPopup && setReady(true), 1500); // 묵상 팝업이 없는 화면
    return () => {
      window.removeEventListener(MEDITATION_POPUP_EVENT, onEvent);
      if (timer) clearTimeout(timer);
    };
  }, []);

  // 2) 팝업 공지 불러오기
  useEffect(() => {
    if (!ready) return;
    const supabase = createClient();
    if (!supabase) return;
    const today = todayKST();
    supabase
      .from("notices")
      .select("id, title, body, popup, popup_start, popup_until, popup_repeat, popup_weekdays, popup_monthdays, popup_dates")
      .eq("popup", true)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => {
        const hidden = read<{ date?: string; ids?: string[] }>(localStorage, HIDE_KEY, {});
        const hiddenIds = hidden.date === today ? (hidden.ids ?? []) : [];
        const closed = read<string[]>(sessionStorage, CLOSED_KEY, []);
        setQueue(
          ((data ?? []) as PopupNotice[]).filter(
            (n) => isPopupDay(n, today) && !hiddenIds.includes(n.id) && !closed.includes(n.id),
          ),
        );
      });
  }, [ready]);

  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  if (!current) return null;

  function close() {
    try {
      const closed = read<string[]>(sessionStorage, CLOSED_KEY, []);
      sessionStorage.setItem(CLOSED_KEY, JSON.stringify([...closed, current.id]));
    } catch {
      /* 무시 */
    }
    setQueue((q) => q.slice(1));
  }

  function hideToday() {
    try {
      const today = todayKST();
      const hidden = read<{ date?: string; ids?: string[] }>(localStorage, HIDE_KEY, {});
      const ids = hidden.date === today ? (hidden.ids ?? []) : [];
      localStorage.setItem(HIDE_KEY, JSON.stringify({ date: today, ids: [...ids, current.id] }));
    } catch {
      /* 무시 */
    }
    close();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="notice-popup-title">
      <div className="w-full max-w-md animate-[slideUp_0.3s_ease-out] overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="bg-gradient-to-br from-accent-500 to-accent-300 px-6 pb-5 pt-6 text-brand-900">
          <p className="text-sm font-semibold">
            공지사항{queue.length > 1 && <span className="ml-1 font-normal">(1/{queue.length})</span>}
          </p>
          <h2 id="notice-popup-title" className="mt-1 text-xl font-bold leading-snug">
            {current.title}
          </h2>
        </div>
        <div className="max-h-[45vh] overflow-y-auto px-6 py-5">
          <p className="line-clamp-[12] whitespace-pre-line leading-7 text-gray-700">{current.body}</p>
          <Link href={`/news/notice/${current.id}`} onClick={close} className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
            자세히 보기 →
          </Link>
        </div>
        <div className="flex border-t border-gray-100 text-sm text-gray-500">
          <button type="button" onClick={hideToday} className="flex-1 py-3.5 hover:bg-gray-50">
            오늘 하루 보지 않기
          </button>
          <span className="w-px bg-gray-100" />
          <button type="button" onClick={close} className="flex-1 py-3.5 font-semibold text-gray-700 hover:bg-gray-50">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
