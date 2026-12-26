"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BANNER_THEMES, BannerArt, type BannerRow } from "@/components/BannerCard";

/**
 * 첫 화면 배너 팝업 (송구영신·성탄 등 절기 안내) — '오늘의 말씀' 팝업보다 먼저 보임
 * window.__graceBannerPopup = "open" | "done"  (묵상 팝업이 이것을 기다림)
 */
export const BANNER_POPUP_EVENT = "grace:banner-popup";
function announce(state: "open" | "done") {
  (window as unknown as { __graceBannerPopup?: string }).__graceBannerPopup = state;
  window.dispatchEvent(new CustomEvent(BANNER_POPUP_EVENT, { detail: state }));
}

/** 묵상 팝업 등: 배너 팝업이 끝난 뒤 실행 (배너가 없으면 곧바로, 최대 3초 기다림) */
export function afterBannerPopup(run: () => void) {
  const w = window as unknown as { __graceBannerPopup?: string };
  if (w.__graceBannerPopup === "done") return run();
  let ran = false;
  const go = () => {
    if (ran) return;
    ran = true;
    window.removeEventListener(BANNER_POPUP_EVENT, onEvent);
    clearTimeout(timer);
    run();
  };
  const onEvent = (e: Event) => (e as CustomEvent<string>).detail === "done" && go();
  window.addEventListener(BANNER_POPUP_EVENT, onEvent);
  // 배너를 불러오는 중이면 기다림, 배너 창이 열려 있으면 닫힐 때까지 기다림
  const timer = setTimeout(() => w.__graceBannerPopup !== "open" && go(), 3000);
}

const HIDE_KEY = "grace:banner-hidden"; // {date, ids}
const CLOSED_KEY = "grace:banner-closed"; // 이번 방문에서 닫은 배너
const todayKST = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
const read = <T,>(store: Storage, key: string, fallback: T): T => {
  try {
    return JSON.parse(store.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
};

export default function BannerPopup() {
  const [queue, setQueue] = useState<BannerRow[]>([]);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return announce("done");
    const today = todayKST();
    supabase
      .from("banners")
      .select("id, theme, kicker, title, subtitle, when_text, where_text, extra, button_label, button_href, start_date, end_date")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(
        ({ data }) => {
          let hiddenIds: string[] = [];
          let closed: string[] = [];
          try {
            const h = read<{ date?: string; ids?: string[] }>(localStorage, HIDE_KEY, {});
            hiddenIds = h.date === today ? (h.ids ?? []) : [];
            closed = read<string[]>(sessionStorage, CLOSED_KEY, []);
          } catch {
            /* 저장 공간 없음 */
          }
          const list = ((data ?? []) as BannerRow[]).filter(
            (b) => (!b.start_date || b.start_date <= today) && (!b.end_date || today <= b.end_date) && !hiddenIds.includes(b.id) && !closed.includes(b.id),
          );
          if (list.length) {
            announce("open");
            setQueue(list);
          } else announce("done");
        },
        () => announce("done"),
      );
  }, []);

  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  if (!current) return null;
  const t = BANNER_THEMES[current.theme] ?? BANNER_THEMES.night;

  function next() {
    setQueue((q) => {
      const rest = q.slice(1);
      if (!rest.length) announce("done");
      return rest;
    });
  }
  function close() {
    try {
      sessionStorage.setItem(CLOSED_KEY, JSON.stringify([...read<string[]>(sessionStorage, CLOSED_KEY, []), current.id]));
    } catch {
      /* 무시 */
    }
    next();
  }
  function hideToday() {
    try {
      const today = todayKST();
      const h = read<{ date?: string; ids?: string[] }>(localStorage, HIDE_KEY, {});
      const ids = h.date === today ? (h.ids ?? []) : [];
      localStorage.setItem(HIDE_KEY, JSON.stringify({ date: today, ids: [...ids, current.id] }));
    } catch {
      /* 무시 */
    }
    close();
  }

  const external = current.button_href.startsWith("http");

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[rgba(9,16,30,0.55)] sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="banner-popup-title">
      <div className="w-full max-w-md animate-[slideUp_0.3s_ease-out] overflow-hidden rounded-t-[26px] bg-white shadow-2xl sm:max-w-3xl sm:rounded-[28px]">
        <div className="sm:flex">
          {/* 배너 */}
          <div className="relative overflow-hidden px-6 pb-6 pt-7 sm:w-[46%] sm:shrink-0 sm:px-8 sm:py-10" style={{ background: t.bg, color: t.fg }}>
            <BannerArt theme={current.theme} />
            <div className="relative">
              {current.kicker && (
                <p className="text-[13px] font-bold tracking-[0.08em]" style={{ color: t.accent }}>
                  {current.kicker}
                </p>
              )}
              <h2 id="banner-popup-title" className="mt-2.5 text-[34px] font-black leading-tight tracking-tight sm:text-[40px]">
                {current.title}
              </h2>
              {current.subtitle && <p className="mt-2.5 whitespace-pre-line text-[15px] leading-relaxed opacity-90">{current.subtitle}</p>}
            </div>
          </div>
          {/* 안내 */}
          <div className="flex flex-col gap-3 px-6 pb-2 pt-5 sm:flex-1 sm:px-8 sm:pb-6 sm:pt-10">
            {current.when_text && <Row label="일시" color={t.label} strong text={current.when_text} />}
            {current.where_text && <Row label="장소" color={t.label} strong text={current.where_text} />}
            {current.extra && <Row label="함께" color={t.label} text={current.extra} />}
            {current.button_label && current.button_href && (
              <Link
                href={current.button_href}
                onClick={close}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="mt-1 flex min-h-12 items-center justify-center rounded-2xl text-[15px] font-bold sm:mt-auto"
                style={{ background: t.btnBg, color: t.btnFg }}
              >
                {current.button_label}
              </Link>
            )}
          </div>
        </div>
        <div className="mt-3 flex border-t border-gray-100 text-sm sm:mt-0">
          <button type="button" onClick={hideToday} className="min-h-[52px] flex-1 text-gray-500 hover:bg-gray-50">
            오늘 하루 보지 않기
          </button>
          <span className="w-px bg-gray-100" />
          <button type="button" onClick={close} className="min-h-[52px] flex-1 font-semibold text-gray-800 hover:bg-gray-50">
            닫기{queue.length > 1 && ` (1/${queue.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, color, text, strong }: { label: string; color: string; text: string; strong?: boolean }) {
  return (
    <div className="flex items-start gap-3.5">
      <span className="w-12 shrink-0 pt-0.5 text-[13px] font-bold" style={{ color }}>
        {label}
      </span>
      <span className={`whitespace-pre-line ${strong ? "text-base font-bold text-gray-900 sm:text-lg" : "text-[15px] leading-relaxed text-gray-700"}`}>{text}</span>
    </div>
  );
}
