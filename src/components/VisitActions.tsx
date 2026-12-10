"use client";

import { useState } from "react";
import { church } from "@/data/church";

const btn =
  "rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:border-brand-300 hover:text-brand-700";

/** 네이버 지도 · 카카오맵 · 주소 복사 · 교회에 전화하기 */
export default function VisitActions() {
  const [copied, setCopied] = useState(false);
  const q = encodeURIComponent(church.address);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(church.addressFull);
    } catch {
      // 클립보드를 못 쓰는 브라우저: 직접 고르기
      window.prompt("주소를 복사해 주세요", church.addressFull);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <a href={`https://map.naver.com/p/search/${q}`} target="_blank" rel="noopener noreferrer" className={btn}>
        네이버 지도에서 보기
      </a>
      <a href={`https://map.kakao.com/?q=${q}`} target="_blank" rel="noopener noreferrer" className={btn}>
        카카오맵에서 보기
      </a>
      <button type="button" onClick={copy} className={btn} aria-live="polite">
        {copied ? "복사했습니다 ✓" : "주소 복사"}
      </button>
      <a href={`tel:${church.visitPhone.replace(/-/g, "")}`} className={btn}>
        교회에 전화하기
      </a>
    </div>
  );
}
