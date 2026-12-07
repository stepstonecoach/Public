"use client";

import { useEffect, useState } from "react";

/** "본문 해설" 버튼 + 해설 창 — 날짜마다 관리자(담임목사 포함)가 입력한 그 날의 해설만 보여 줌 */
export default function CommentaryButton({
  commentary,
  dateLabel,
  reference,
}: {
  commentary: string | null;
  dateLabel: string;
  reference: string;
}) {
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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold shadow-sm ${
          commentary ? "bg-accent-500 text-brand-900 hover:bg-accent-300" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
        }`}
      >
        본문 해설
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
                <p className="text-sm font-medium text-accent-700">본문 해설 · {dateLabel}</p>
                <h2 id="commentary-title" className="text-lg font-bold text-gray-900">
                  {reference || "본문"}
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
            {commentary ? (
              <div className="mt-5 whitespace-pre-line text-[16px] leading-8 text-gray-800">{commentary}</div>
            ) : (
              <p className="mt-5 rounded-xl bg-gray-50 px-4 py-6 text-center text-gray-500">이 날의 본문 해설이 아직 등록되지 않았습니다.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
