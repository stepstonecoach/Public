/** 크롬·엣지 등에서 받은 '앱 설치' 요청을 보관 (버튼을 누를 때 띄움) */
export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export const INSTALL_READY_EVENT = "grace:install-ready";

type W = Window & { __graceInstallPrompt?: BeforeInstallPromptEvent | null };

export function captureInstallPrompt() {
  const w = window as W;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // 브라우저 기본 배너 대신 교회 버튼으로
    w.__graceInstallPrompt = e as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event(INSTALL_READY_EVENT));
  });
  window.addEventListener("appinstalled", () => {
    w.__graceInstallPrompt = null;
    window.dispatchEvent(new Event(INSTALL_READY_EVENT));
  });
}

export const getInstallPrompt = () => (window as W).__graceInstallPrompt ?? null;
export const clearInstallPrompt = () => {
  (window as W).__graceInstallPrompt = null;
};

export type Platform =
  | "installed" // 이미 홈 화면 앱으로 열림
  | "ios-safari"
  | "ios-other" // 아이폰 크롬·엣지 등
  | "ios-inapp" // 아이폰 카톡·네이버·인스타 등 앱 안 브라우저
  | "android-chrome"
  | "android-samsung"
  | "android-inapp"
  | "android-other"
  | "desktop";

export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const inApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|BAND\/|DaumApps|everytimeApp/i.test(ua);
  if (ios) {
    if (inApp) return "ios-inapp";
    if (/CriOS|FxiOS|EdgiOS|Whale/i.test(ua)) return "ios-other";
    return "ios-safari";
  }
  if (android) {
    if (inApp || /; wv\)/.test(ua)) return "android-inapp";
    if (/SamsungBrowser/i.test(ua)) return "android-samsung";
    if (/Chrome\//.test(ua) && !/EdgA|OPR|Whale/i.test(ua)) return "android-chrome";
    return "android-other";
  }
  return "desktop";
}
