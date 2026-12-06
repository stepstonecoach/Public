"use client";

import { useEffect, useState } from "react";

/** "담임목사 해설보기" 버튼 + 해설 창 */
export default function CommentaryButton({ commentary, pastorName }: { commentary: string | null; pastorName: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!commentary) {
    return (
      <span className="rounded-lg bg-gray-100 px-4 py-2 text-sm text-gray-400" title="아직 해설이 등록되지 않았습니다">
        해설 준비 중
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shrink-0 rounded-lg bg-accent-500 px-4 py-2 text-sm font-semibold text-brand-900 shadow-sm hover:bg-accent-300"
      >
        담임목사 해설보기
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="commentary-title"
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-accent-700">담임목사 해설</p>
                <h2 id="commentary-title" className="text-lg font-bold text-gray-900">
                  {pastorName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-gray-500 hover:bg-gray-100"
                aria-label="닫기"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div className="mt-5 whitespace-pre-line text-[16px] leading-8 text-gray-800">{commentary}</div>
          </div>
        </div>
      )}
    </>
  );
}
