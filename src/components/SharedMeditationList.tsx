"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSharedPage, type SharedPage } from "@/lib/actions/todayWord";

const PAGE_SIZE = 5;

/** 그 날 성도들이 공개한 묵상 — 5개씩, 숫자 탭 (승인 성도만 내용이 옴) */
export default function SharedMeditationList({ date, onNavigate }: { date: string; onNavigate?: () => void }) {
  const [data, setData] = useState<SharedPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async (page: number) => {
    setLoading(true);
    const res = await getSharedPage(date, page).catch(() => null);
    setData((prev) => (res && (res.items.length || page === 1) ? res : res ? { ...res, total: prev?.total ?? 0 } : prev));
    setExpanded(null);
    setLoading(false);
  };

  useEffect(() => {
    if (!date) return;
    setData(null);
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = data?.page ?? 1;
  const start = Math.floor((page - 1) / 10) * 10 + 1;
  const numbers = Array.from({ length: Math.min(10, pages - start + 1) }, (_, i) => start + i);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3">
        <h3 className="font-bold text-gray-900">
          성도들의 은혜 나눔 {data && <span className="text-sm font-normal text-gray-500">{total}편</span>}
        </h3>
        <Link href={`/meditation/shared?date=${date}`} onClick={onNavigate} className="text-sm text-brand-700 hover:underline">
          댓글 보기 →
        </Link>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 pt-2">
        {!data ? (
          <p className="py-4 text-center text-sm text-gray-400">불러오는 중…</p>
        ) : total === 0 ? (
          <p className="rounded-xl bg-gray-50 px-4 py-4 text-center text-sm text-gray-500">이 날 나눈 묵상이 아직 없습니다.</p>
        ) : (
          <ul className={`divide-y divide-gray-100 rounded-xl border border-gray-200 ${loading ? "opacity-50" : ""}`}>
            {data.items.map((m) => {
              const isOpen = expanded === m.id;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : m.id)}
                    aria-expanded={isOpen}
                    className="block w-full px-3 py-2.5 text-left hover:bg-gray-50"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-brand-800">
                        {m.author_name} 성도
                        {m.mine && <span className="ml-1.5 rounded bg-brand-50 px-1.5 py-0.5 text-xs text-brand-700">내 글</span>}
                      </span>
                      <span className="shrink-0 text-xs text-gray-400">
                        {m.comment_count > 0 && `댓글 ${m.comment_count} · `}
                        {isOpen ? "접기" : "펼치기"}
                      </span>
                    </div>
                    <p className={`mt-1 whitespace-pre-line text-sm leading-6 text-gray-700 ${isOpen ? "" : "line-clamp-2"}`}>{m.content}</p>
                    {isOpen && m.prayer && (
                      <div className="mt-2 rounded-lg bg-accent-100/60 px-3 py-2">
                        <p className="text-xs font-semibold text-accent-700">오늘의 기도</p>
                        <p className="mt-0.5 whitespace-pre-line text-sm text-gray-800">{m.prayer}</p>
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {pages > 1 && (
          <nav className="mt-2 flex flex-wrap items-center justify-center gap-1 text-sm" aria-label="나눔 페이지">
            {start > 1 && (
              <button type="button" onClick={() => load(start - 1)} className="rounded-md px-2.5 py-1 text-gray-600 hover:bg-gray-100">
                ‹
              </button>
            )}
            {numbers.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => load(n)}
                disabled={loading}
                aria-current={n === page ? "page" : undefined}
                className={`min-w-8 rounded-md px-2.5 py-1 font-medium ${n === page ? "bg-brand-600 text-white" : "text-gray-700 hover:bg-gray-100"}`}
              >
                {n}
              </button>
            ))}
            {start + 10 <= pages && (
              <button type="button" onClick={() => load(start + 10)} className="rounded-md px-2.5 py-1 text-gray-600 hover:bg-gray-100">
                ›
              </button>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
