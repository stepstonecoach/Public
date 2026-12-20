"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  INSTALL_READY_EVENT,
  clearInstallPrompt,
  detectPlatform,
  getInstallPrompt,
  type Platform,
} from "@/lib/installPrompt";

const SITE = "ingrace.kr";

/** 아이폰 공유 버튼 모양 */
const ShareIcon = () => (
  <svg className="mx-0.5 inline-block align-[-3px]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-label="공유 버튼">
    <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Key = ({ children }: { children: ReactNode }) => (
  <b className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold text-gray-800">{children}</b>
);

const GUIDE: Record<Exclude<Platform, "installed">, { title: string; steps: ReactNode[]; note?: string }> = {
  "ios-safari": {
    title: "아이폰 (사파리)",
    steps: [
      <>
        화면 아래 <ShareIcon /> <Key>공유</Key> 버튼을 누르세요. 공유 버튼이 안 보이면 주소창 옆 <Key>⋯</Key>을 먼저 누르세요.
      </>,
      <>
        목록을 조금 내려 <Key>홈 화면에 추가</Key>를 누르세요.
      </>,
      <>
        오른쪽 위 <Key>추가</Key>를 누르면 끝!
      </>,
    ],
  },
  "ios-other": {
    title: "아이폰 (크롬·엣지 등)",
    steps: [
      <>
        주소창 옆 <ShareIcon /> <Key>공유</Key> 버튼을 누르세요.
      </>,
      <>
        <Key>홈 화면에 추가</Key>를 누르세요. (목록에 없으면 사파리로 열어 주세요)
      </>,
      <>
        <Key>추가</Key>를 누르면 끝!
      </>,
    ],
  },
  "ios-inapp": {
    title: "카카오톡 등 앱 안에서 열었어요",
    steps: [
      <>
        먼저 사파리로 열어야 합니다. 화면 아래(또는 위)의 <Key>⋯</Key> 또는 <ShareIcon /> 버튼을 누르세요.
      </>,
      <>
        <Key>Safari로 열기</Key>(또는 다른 브라우저로 열기)를 누르세요.
      </>,
      <>
        사파리에서 <ShareIcon /> <Key>공유</Key> → <Key>홈 화면에 추가</Key> → <Key>추가</Key>
      </>,
    ],
    note: "메뉴가 안 보이면 아래 '주소 복사'를 눌러 사파리 주소창에 붙여 넣으세요.",
  },
  "android-chrome": {
    title: "안드로이드 (크롬)",
    steps: [
      <>
        오른쪽 위 <Key>⋮</Key> 메뉴를 누르세요.
      </>,
      <>
        <Key>앱 설치</Key> 또는 <Key>홈 화면에 추가</Key>를 누르세요.
      </>,
      <>
        <Key>설치</Key>(<Key>추가</Key>)를 누르면 끝!
      </>,
    ],
  },
  "android-samsung": {
    title: "갤럭시 (삼성 인터넷)",
    steps: [
      <>
        화면 아래 <Key>≡</Key> 메뉴를 누르세요.
      </>,
      <>
        <Key>현재 페이지 추가</Key> → <Key>홈 화면</Key>을 누르세요.
      </>,
      <>
        <Key>추가</Key>를 누르면 끝!
      </>,
    ],
  },
  "android-inapp": {
    title: "카카오톡 등 앱 안에서 열었어요",
    steps: [
      <>
        아래 <Key>크롬으로 열기</Key>를 누르세요. (또는 오른쪽 위 <Key>⋮</Key> → <Key>다른 브라우저로 열기</Key>)
      </>,
      <>
        크롬에서 오른쪽 위 <Key>⋮</Key> → <Key>앱 설치</Key> 또는 <Key>홈 화면에 추가</Key>
      </>,
      <>
        <Key>설치</Key>를 누르면 끝!
      </>,
    ],
  },
  "android-other": {
    title: "안드로이드",
    steps: [
      <>
        브라우저 메뉴(<Key>⋮</Key> 또는 <Key>≡</Key>)를 누르세요.
      </>,
      <>
        <Key>홈 화면에 추가</Key>(또는 <Key>앱 설치</Key>)를 누르세요.
      </>,
      <>잘 안 되면 크롬이나 삼성 인터넷으로 열어 주세요.</>,
    ],
  },
  desktop: {
    title: "컴퓨터 (크롬·엣지)",
    steps: [
      <>
        주소창 오른쪽 끝의 <Key>설치</Key> 아이콘(모니터 모양)을 누르세요.
      </>,
      <>
        아이콘이 없으면 메뉴 <Key>⋮</Key> → <Key>저장 및 공유</Key>(또는 <Key>앱</Key>) → <Key>설치</Key>를 누르세요.
      </>,
      <>바탕화면과 시작 메뉴에 그레이스교회 아이콘이 생깁니다.</>,
    ],
    note: "스마트폰에서는 아래 QR 코드를 카메라로 찍어 들어온 뒤, 같은 버튼을 눌러 주세요.",
  },
};

type Variant = "hero" | "footer" | "menu";

/** '홈 화면에 추가하기' — 바로 설치할 수 있으면 설치 창, 아니면 기기별 안내 */
export default function InstallAppButton({ variant = "footer", onDone }: { variant?: Variant; onDone?: () => void }) {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [canPrompt, setCanPrompt] = useState(false);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    const sync = () => setCanPrompt(!!getInstallPrompt());
    sync();
    window.addEventListener(INSTALL_READY_EVENT, sync);
    return () => window.removeEventListener(INSTALL_READY_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!platform || platform === "installed") return null;

  const start = async () => {
    const p = getInstallPrompt();
    if (p) {
      await p.prompt();
      const { outcome } = await p.userChoice;
      clearInstallPrompt();
      setCanPrompt(false);
      if (outcome === "accepted") return onDone?.();
    }
    setOpen(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`https://${SITE}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* 복사 불가 — 주소가 화면에 보이므로 직접 입력 */
    }
  };

  const guide = GUIDE[platform];
  const isPhone = platform.startsWith("ios") || platform.startsWith("android");
  const chromeIntent = `intent://${typeof window !== "undefined" ? window.location.host : SITE}/#Intent;scheme=https;package=com.android.chrome;end`;

  const btnClass = {
    hero: "inline-flex items-center gap-1.5 rounded-lg border border-white/40 px-4 py-2 text-sm font-semibold hover:bg-white/10 sm:gap-2 sm:px-5 sm:py-3 sm:text-base",
    footer: "inline-flex items-center gap-1.5 rounded-md border border-white/30 px-3 py-1.5 text-sm hover:bg-white/10",
    menu: "flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-base text-accent-700",
  }[variant];

  return (
    <>
      <button type="button" onClick={start} className={btnClass}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <rect x="6" y="2" width="12" height="20" rx="2.5" />
          <path d="M12 7v7M9 11l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {variant === "hero" && !isPhone ? "앱으로 설치하기" : canPrompt ? "앱으로 설치하기" : "홈 화면에 추가하기"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-title"
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white text-gray-800 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 bg-brand-50 px-6 py-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-xl shadow-sm" />
              <div>
                <h2 id="install-title" className="text-lg font-bold text-gray-900">
                  홈 화면에 추가하기
                </h2>
                <p className="text-sm text-brand-800">{guide.title}</p>
              </div>
            </div>

            <ol className="space-y-3 px-6 py-5">
              {guide.steps.map((s, i) => (
                <li key={i} className="flex gap-3 leading-7">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>

            {guide.note && <p className="mx-6 mb-4 rounded-lg bg-accent-100 px-3 py-2 text-sm text-accent-700">{guide.note}</p>}
            {platform === "desktop" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/icons/qr.png" alt={`${SITE} QR 코드`} className="mx-auto mb-4 h-36 w-36" />
            )}

            <div className="flex flex-wrap gap-2 px-6 pb-5">
              {platform === "android-inapp" && (
                <a href={chromeIntent} className="flex-1 rounded-xl bg-brand-600 px-4 py-3 text-center font-semibold text-white hover:bg-brand-700">
                  크롬으로 열기
                </a>
              )}
              {(platform === "ios-inapp" || platform === "android-inapp" || platform === "android-other") && (
                <button type="button" onClick={copy} className="flex-1 rounded-xl border border-gray-300 px-4 py-3 font-semibold text-gray-700 hover:bg-gray-50">
                  {copied ? "복사했습니다 ✓" : `주소 복사 (${SITE})`}
                </button>
              )}
            </div>
            <p className="px-6 pb-4 text-center text-xs text-gray-500">
              홈 화면의 교회 아이콘을 누르면 주소창 없이 앱처럼 열립니다. 앱스토어에서 받는 앱이 아니라 업데이트도 필요 없어요.
            </p>
            <button type="button" onClick={() => setOpen(false)} className="w-full border-t border-gray-100 py-3.5 font-semibold text-gray-700 hover:bg-gray-50">
              닫기
            </button>
          </div>
        </div>
      )}
    </>
  );
}
