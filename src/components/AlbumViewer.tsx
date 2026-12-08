"use client";

import { useCallback, useEffect, useState } from "react";

/** 사진 바둑판 + 누르면 크게 보기 (← → 키, 넘기기) */
export default function AlbumViewer({ title, urls }: { title: string; urls: string[] }) {
  const [idx, setIdx] = useState<number | null>(null);
  const go = useCallback((d: number) => setIdx((i) => (i === null ? i : (i + d + urls.length) % urls.length)), [urls.length]);

  useEffect(() => {
    if (idx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIdx(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [idx, go]);

  return (
    <>
      <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {urls.map((u, i) => (
          <li key={u}>
            <button type="button" onClick={() => setIdx(i)} className="block aspect-square w-full overflow-hidden rounded-lg bg-gray-100" aria-label={`${title} 사진 ${i + 1} 크게 보기`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" loading="lazy" className="h-full w-full object-cover hover:opacity-90" />
            </button>
          </li>
        ))}
      </ul>

      {idx !== null && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90" role="dialog" aria-modal="true" onClick={() => setIdx(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urls[idx]} alt={`${title} 사진 ${idx + 1}`} className="max-h-[90vh] max-w-[95vw] object-contain" onClick={(e) => e.stopPropagation()} />
          <p className="absolute left-1/2 top-3 -translate-x-1/2 text-sm text-white/80">
            {idx + 1} / {urls.length}
          </p>
          <button type="button" onClick={() => setIdx(null)} className="absolute right-3 top-2 p-2 text-3xl leading-none text-white/80 hover:text-white" aria-label="닫기">
            ×
          </button>
          {urls.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                className="absolute left-1 top-1/2 -translate-y-1/2 p-3 text-4xl text-white/70 hover:text-white"
                aria-label="이전 사진"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                className="absolute right-1 top-1/2 -translate-y-1/2 p-3 text-4xl text-white/70 hover:text-white"
                aria-label="다음 사진"
              >
                ›
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
