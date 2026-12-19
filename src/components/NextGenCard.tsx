"use client";

import { useRef, useState } from "react";
import { linesOf, type NextGenCardRow, type NextGenLine } from "@/data/nextGen";

const PAGE_SIZE = 5;
const dateLabel = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return `${y}.${String(m).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
};

/** 생활 속 네 순간 아이콘 (일어날 때·앉았을 때·길을 갈 때·누웠을 때 — 신 6:7) */
function Icon({ name }: { name: NextGenLine["icon"] }) {
  const common = { width: 28, height: 28, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "wake":
      return (
        <svg {...common}>
          <circle cx="12" cy="13" r="7" />
          <path d="M12 9.5V13l2.5 1.5M5 4 2.5 6.5M19 4l2.5 2.5" />
        </svg>
      );
    case "meal":
      return (
        <svg {...common}>
          <path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11M17 3c-1.7 1-2.5 3-2.5 6 0 1.5 1 2.5 2.5 2.5V21" />
        </svg>
      );
    case "road":
      return (
        <svg {...common}>
          <path d="M12 3v18M12 5h6l2 2.5-2 2.5h-6M12 12H6l-2 2.5L6 17h6" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
        </svg>
      );
  }
}

/** 설교 페이지 '다음세대와 함께' — 위: 카드(기본은 최신 주) / 아래: 지난 카드 목록 5개씩 + 숫자 탭 (문구: data/nextGen.ts) */
export default function NextGenCard({ id, cards }: { id: string; cards: NextGenCardRow[] }) {
  const weeks = cards;
  const [g, setG] = useState<NextGenCardRow | null>(weeks[0] ?? null);
  const [page, setPage] = useState(1);
  const cardRef = useRef<HTMLDivElement>(null);
  // 목록에는 지금 보고 있는 카드를 빼고 나머지 주만 (1편뿐이면 목록 없음)
  const others = weeks.filter((w) => w.sermon_date !== g?.sermon_date);
  const pages = Math.max(1, Math.ceil(others.length / PAGE_SIZE));
  const list = others.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  if (!g) return null; // 아직 카드가 없으면 칸을 보이지 않음
  const [y, m, d] = g.sermon_date.split("-");
  const show = (w: NextGenCardRow) => {
    setG(w);
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <section id={id} className="scroll-mt-20" aria-labelledby={`${id}-title`}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="text-xl font-bold text-gray-900">
          다음세대와 함께
        </h2>
        <span className="text-sm text-gray-500">{weeks.length}편</span>
      </div>

      <div ref={cardRef} className="scroll-mt-20 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* 주제 · 요절 */}
        <div className="space-y-1.5 px-5 py-4 text-sm leading-6 sm:px-6">
          <p className="text-xs font-semibold text-accent-700">
            {y}. {Number(m)}. {Number(d)} 주일 설교 「{g.sermon_title}」를 자녀와 함께 나눠요
          </p>
          <p>
            <span className="mr-1.5 font-bold text-brand-800">주제</span>
            <span className="text-gray-800">{g.theme}</span> <span className="text-gray-500">({g.theme_ref})</span>
          </p>
          <p>
            <span className="mr-1.5 font-bold text-brand-800">요절</span>
            <span className="text-gray-800">{g.verse}</span> <span className="text-gray-500">({g.verse_ref})</span>
          </p>
        </div>

        {/* 매일 매일 자녀를 축복하세요 */}
        <div className="bg-brand-50/70 px-3 pb-3 pt-2.5 sm:px-4">
          <p className="mb-2 px-1 text-xs font-bold text-brand-800">매일 매일 자녀를 축복하세요!</p>
          <ul className="space-y-2">
            {linesOf(g).map((l) => (
              <li key={l.when} className="flex overflow-hidden rounded-lg bg-white">
                <div className="flex w-[5.5rem] shrink-0 flex-col items-center justify-center gap-1 bg-brand-600 px-2 py-3 text-white sm:w-28 sm:flex-row sm:gap-1.5">
                  <Icon name={l.icon} />
                  <span className="text-sm font-bold">{l.when}</span>
                </div>
                <div className="min-w-0 flex-1 px-3 py-2.5 sm:px-4">
                  <p className="text-[0.7rem] leading-4 text-brand-700">{l.guide}</p>
                  <p className="mt-1 font-medium leading-6 text-gray-900">“{l.text}”</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 다른 주 카드 목록 */}
      {list.length > 0 && (
      <ul className="mt-4 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
        {list.map((w) => {
          const active = false;
          return (
            <li key={w.sermon_date}>
              <button
                type="button"
                onClick={() => show(w)}
                aria-current={active ? "true" : undefined}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${active ? "bg-brand-50" : "hover:bg-gray-50"}`}
              >
                {w.video_id ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`https://i.ytimg.com/vi/${w.video_id}/mqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-24 shrink-0 rounded-md bg-gray-100 object-cover sm:w-28"
                  />
                ) : (
                  <span className="flex aspect-video w-24 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-600 sm:w-28">
                    <Icon name="wake" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-gray-500">{dateLabel(w.sermon_date)} 주일</span>
                  <span className={`line-clamp-1 font-semibold ${active ? "text-brand-800" : "text-gray-900"}`}>{w.sermon_title}</span>
                  <span className="line-clamp-1 text-xs text-gray-500">{w.theme}</span>
                </span>
                {active && <span className="shrink-0 text-xs font-semibold text-brand-700">보는 중</span>}
              </button>
            </li>
          );
        })}
      </ul>
      )}

      {pages > 1 && (
        <nav className="mt-3 flex items-center justify-center gap-0.5 text-sm" aria-label="다음세대와 함께 페이지">
          <button type="button" onClick={() => setPage(page - 1)} disabled={page === 1} aria-label="이전 페이지" className="rounded-md px-1.5 py-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30">
            ‹
          </button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPage(n)}
              aria-current={n === page ? "page" : undefined}
              className={`min-w-7 rounded-md px-1.5 py-1 font-medium ${n === page ? "bg-brand-600 text-white" : "text-gray-700 hover:bg-gray-100"}`}
            >
              {n}
            </button>
          ))}
          <button type="button" onClick={() => setPage(page + 1)} disabled={page === pages} aria-label="다음 페이지" className="rounded-md px-1.5 py-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30">
            ›
          </button>
        </nav>
      )}
    </section>
  );
}
