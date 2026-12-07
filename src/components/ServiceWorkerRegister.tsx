"use client";

import { useEffect } from "react";
import { captureInstallPrompt } from "@/lib/installPrompt";

/** 서비스 워커 등록 (배포된 사이트에서만) — 홈 화면에 추가·오프라인 안내 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    captureInstallPrompt(); // '홈 화면에 추가하기' 버튼에서 쓸 설치 요청 보관
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
