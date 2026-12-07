"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import MeditateButton from "@/components/MeditateButton";
import { getReading } from "@/lib/actions/reading";
import { formatDate } from "@/lib/format";
import { kstIso, todayKST } from "@/lib/meditations";

const HIDE_TODAY_KEY = "grace:today-popup-hidden"; // 값 = 숨긴 날짜 (오늘 하루 보지 않기)
const CLOSED_SESSION_KEY = "grace:today-popup-closed"; // 이번 방문에서 닫음

/**
 * 공지 팝업이 이 팝업 다음에 뜨도록 알려 줌
 * window.__graceMeditationPopup = "open" | "done" | "busy"(묵상 창을 연 경우 — 공지는 이번엔 띄우지 않음)
 */
export const MEDITATION_POPUP_EVENT = "grace:meditation-popup";
function announce(state: "open" | "done" | "busy") {
  (window as unknown as { __graceMeditationPopup?: string }).__graceMeditationPopup = state;
  window.dispatchEvent(new CustomEvent(MEDITATION_POPUP_EVENT, { detail: state }));
}

/** 스마트폰으로 홈을 열면 [오늘의 묵상]을 팝업으로 보여 줌 (하루 한 번, 닫으면 이번 방문 동안 다시 안 뜸) */
export default function TodayMeditationPopup({ motto }: { motto?: { year: number; text: string } | null }) {
  const [show, setShow] = useState(false);
  const [today, setToday] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    const isPhone = window.matchMedia("(max-width: 767px)").matches;
    if (!isPhone) return announce("done");
    const t = todayKST();
    try {
      if (window.localStorage.getItem(HIDE_TODAY_KEY) === t) return announce("done");
      if (window.sessionStorage.getItem(CLOSED_SESSION_KEY) === "1") return announce("done");
    } catch {
      /* 저장 공간 사용 불가 — 그냥 표시 */
    }
    announce("open");
    setToday(t);
    setShow(true);
    getReading(t)
      .then((r) => setReference(r?.reference ?? ""))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [show]);

  const close = (reason: "done" | "busy" = "done") => {
    try {
      window.sessionStorage.setItem(CLOSED_SESSION_KEY, "1");
    } catch {
      /* 무시 */
    }
    setShow(false);
    announce(reason);
  };

  const hideToday = () => {
    try {
      window.localStorage.setItem(HIDE_TODAY_KEY, todayKST());
    } catch {
      /* 무시 */
    }
    close();
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 md:hidden" role="dialog" aria-modal="true" aria-labelledby="today-popup-title">
      <div className="w-full animate-[slideUp_0.3s_ease-out] overflow-hidden rounded-t-3xl bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-brand-700 to-brand-500 px-6 pb-6 pt-7 text-white">
          <p className="text-sm text-brand-100">{today && formatDate(kstIso(today))}</p>
          <h2 id="today-popup-title" className="mt-1 text-2xl font-bold">
            오늘의 묵상
          </h2>
          <p className="mt-3 text-lg font-semibold">{reference || "성서유니온 매일성경"}</p>
          {motto && (
            <p className="mt-3 text-sm text-brand-50">
              <span className="font-semibold text-accent-300">{motto.year} 표어</span> “{motto.text}”
            </p>
          )}
        </div>

        <div className="space-y-3 px-6 py-5">
          <p className="text-sm leading-6 text-gray-600">
            말씀을 읽고, 마음에 주신 은혜를 기록하며 하루를 시작해 보세요.
          </p>
          <MeditateButton
            onOpened={() => close("busy")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-4 text-base font-bold text-white shadow-sm hover:bg-brand-700"
          />
          <Link
            href="/meditation/my"
            onClick={() => close("busy")}
            className="block w-full rounded-xl border border-brand-200 px-5 py-3 text-center text-sm font-semibold text-brand-700"
          >
            내 묵상 노트
          </Link>
        </div>

        <div className="flex border-t border-gray-100 text-sm text-gray-500">
          <button type="button" onClick={hideToday} className="flex-1 py-3.5 hover:bg-gray-50">
            오늘 하루 보지 않기
          </button>
          <span className="w-px bg-gray-100" />
          <button type="button" onClick={() => close()} className="flex-1 py-3.5 font-semibold text-gray-700 hover:bg-gray-50">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
