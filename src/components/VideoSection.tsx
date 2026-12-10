"use client";

import { useEffect, useRef, useState } from "react";
import { thumbnailUrl, watchUrl, type Video } from "@/lib/videoTitle";

const PAGE_SIZE = 5;

const dateLabel = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  const w = ["일", "월", "화", "수", "목", "금", "토"][new Date(Date.UTC(y, m - 1, day)).getUTCDay()];
  return `${y}.${String(m).padStart(2, "0")}.${String(day).padStart(2, "0")} (${w})`;
};

/** 위: 플레이어(기본은 가장 최신 영상) / 아래: 5개씩 목록 + 숫자 탭 */
export default function VideoSection({ id, title, videos }: { id: string; title: string; videos: Video[] }) {
  const [current, setCurrent] = useState<Video | null>(videos[0] ?? null);
  const [page, setPage] = useState(1);
  const playerRef = useRef<HTMLDivElement>(null);
  // 유튜브에서 '다른 사이트 재생'을 막아 둔 영상은 플레이어 대신 유튜브로 가는 화면을 보여 줌
  const [blocked, setBlocked] = useState<Record<string, boolean>>({});
  const currentId = current?.video_id;
  useEffect(() => {
    if (!currentId || currentId in blocked) return;
    let alive = true;
    fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(currentId))}`)
      .then((r) => alive && (r.status === 401 || r.status === 403) && setBlocked((b) => ({ ...b, [currentId]: true })))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [currentId, blocked]);

  const pages = Math.max(1, Math.ceil(videos.length / PAGE_SIZE));
  const list = videos.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // 숫자 탭은 10개씩 묶어서
  // 숫자 탭은 7개씩 묶어서 (1~7, 8~14 …)
  const GROUP = 7;
  const start = Math.floor((page - 1) / GROUP) * GROUP + 1;
  const numbers = Array.from({ length: Math.min(GROUP, pages - start + 1) }, (_, i) => start + i);

  const play = (v: Video) => {
    setCurrent(v);
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id={id} className="scroll-mt-20" aria-labelledby={`${id}-title`}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="text-xl font-bold text-gray-900">
          {title}
        </h2>
        <span className="text-sm text-gray-500">{videos.length}편</span>
      </div>

      {!current ? (
        <p className="rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">아직 등록된 영상이 없습니다.</p>
      ) : (
        <>
          <div ref={playerRef} className="scroll-mt-20 overflow-hidden rounded-2xl bg-black shadow-sm">
            <div className="relative aspect-video">
              {blocked[current.video_id] ? (
                <a
                  href={watchUrl(current.video_id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbnailUrl(current.video_id)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
                  <span className="relative rounded-xl bg-accent-500 px-5 py-2.5 font-bold text-brand-900 shadow group-hover:bg-accent-300">
                    ▶ 유튜브에서 보기
                  </span>
                  <span className="relative px-4 text-center text-xs text-white/90 drop-shadow">이 영상은 유튜브에서만 재생됩니다.</span>
                </a>
              ) : (
              <iframe
                key={current.video_id}
                src={`https://www.youtube-nocookie.com/embed/${current.video_id}?rel=0&playsinline=1`}
                title={current.title}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
              )}
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xs font-medium text-accent-700">
              {dateLabel(current.video_date)}
              {current.service && ` · ${current.service}`}
            </p>
            <h3 className="mt-0.5 text-lg font-bold leading-snug text-gray-900">{current.title}</h3>
            <p className="mt-0.5 text-sm text-gray-600">
              {[current.scripture, current.preacher].filter(Boolean).join(" · ")}
              <a href={watchUrl(current.video_id)} target="_blank" rel="noopener noreferrer" className="ml-2 text-brand-700 hover:underline">
                유튜브에서 보기 ↗
              </a>
            </p>
          </div>

          <ul className="mt-4 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
            {list.map((v) => {
              const active = v.video_id === current.video_id;
              return (
                <li key={v.video_id}>
                  <button
                    type="button"
                    onClick={() => play(v)}
                    aria-current={active ? "true" : undefined}
                    className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${active ? "bg-brand-50" : "hover:bg-gray-50"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailUrl(v.video_id)}
                      alt=""
                      loading="lazy"
                      className="aspect-video w-24 shrink-0 rounded-md bg-gray-100 object-cover sm:w-28"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-gray-500">{dateLabel(v.video_date)}</span>
                      <span className={`line-clamp-1 font-semibold ${active ? "text-brand-800" : "text-gray-900"}`}>{v.title}</span>
                      <span className="line-clamp-1 text-xs text-gray-500">
                        {[v.scripture, v.preacher].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {active && <span className="shrink-0 text-xs font-semibold text-brand-700">재생 중</span>}
                  </button>
                </li>
              );
            })}
          </ul>

          {pages > 1 && (
            <nav className="mt-3 flex items-center justify-center gap-0.5 text-sm" aria-label={`${title} 페이지`}>
              {(
                [
                  ["«", 1, "처음"],
                  ["‹", page - 1, "이전"],
                ] as const
              ).map(([label, to, name]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setPage(to)}
                  disabled={page === 1}
                  aria-label={`${name} 페이지`}
                  className="rounded-md px-1.5 py-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  {label}
                </button>
              ))}
              {numbers.map((n) => (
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
              {(
                [
                  ["›", page + 1, "다음"],
                  ["»", pages, "마지막"],
                ] as const
              ).map(([label, to, name]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setPage(to)}
                  disabled={page === pages}
                  aria-label={`${name} 페이지`}
                  className="rounded-md px-1.5 py-1 text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  {label}
                </button>
              ))}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
