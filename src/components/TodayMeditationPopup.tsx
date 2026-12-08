"use client";

import { useEffect } from "react";
import { useMeditation } from "@/components/MeditationProvider";
import { todayKST } from "@/lib/meditations";

const HIDE_TODAY_KEY = "grace:today-popup-hidden"; // 값 = 숨긴 날짜 (오늘 하루 보지 않기)
const CLOSED_SESSION_KEY = "grace:today-popup-closed"; // 이번 방문에서 닫음

/**
 * 공지 팝업이 이 팝업 다음에 뜨도록 알려 줌
 * window.__graceMeditationPopup = "open" | "done"
 */
export const MEDITATION_POPUP_EVENT = "grace:meditation-popup";
function announce(state: "open" | "done") {
  (window as unknown as { __graceMeditationPopup?: string }).__graceMeditationPopup = state;
  window.dispatchEvent(new CustomEvent(MEDITATION_POPUP_EVENT, { detail: state }));
}

/**
 * 스마트폰으로 홈을 열면 위(오늘의 본문)·아래(나의 묵상)로 나뉜 [오늘의 말씀 묵상] 창을 첫 팝업으로 띄움
 * 하루 한 번 — 닫으면 이번 방문 동안 다시 안 뜨고, [오늘 하루 보지 않기]를 누르면 오늘은 안 뜸
 * 닫힌 뒤에 공지 팝업이 이어서 뜸
 */
export default function TodayMeditationPopup() {
  const { openNew } = useMeditation();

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
    openNew({
      date: t,
      onHideToday: () => {
        try {
          window.localStorage.setItem(HIDE_TODAY_KEY, todayKST());
        } catch {
          /* 무시 */
        }
      },
      onClosed: () => {
        try {
          window.sessionStorage.setItem(CLOSED_SESSION_KEY, "1");
        } catch {
          /* 무시 */
        }
        announce("done");
      },
    });
    // 첫 화면에 들어올 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
