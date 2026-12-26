"use client";

import { useCallback, useEffect, useState } from "react";
import { afterBannerPopup } from "@/components/BannerPopup";
import Link from "next/link";
import ScriptureText from "@/components/ScriptureText";
import { useMeditation } from "@/components/MeditationProvider";
import { getSharedPage, getTodayWord, type SharedPage, type TodayWord } from "@/lib/actions/todayWord";
import { formatDate } from "@/lib/format";
import { kstIso, todayKST } from "@/lib/meditations";

const HIDE_TODAY_KEY = "grace:today-popup-hidden"; // 값 = 숨긴 날짜 (오늘 하루 보지 않기)
const CLOSED_SESSION_KEY = "grace:today-popup-closed"; // 이번 방문에서 닫음
const PAGE_SIZE = 5;
const FONT_SIZES = [15, 17, 19, 21];

/** 홈의 [전체 보기] 등에서 이 팝업을 다시 열 때 */
export const OPEN_TODAY_WORD_EVENT = "grace:open-today-word";

/**
 * 공지 팝업이 이 팝업 다음에 뜨도록 알려 줌
 * window.__graceMeditationPopup = "open" | "done"
 */
export const MEDITATION_POPUP_EVENT = "grace:meditation-popup";
function announce(state: "open" | "done") {
  (window as unknown as { __graceMeditationPopup?: string }).__graceMeditationPopup = state;
  window.dispatchEvent(new CustomEvent(MEDITATION_POPUP_EVENT, { detail: state }));
}

/**
 * 홈을 처음 열면 '오늘의 말씀 묵상' 전체 보기를 팝업으로 (로그인과 상관없이)
 * - 누구나: 오늘의 본문 + 본문 해설
 * - 승인 성도: 내 묵상 노트 기록 + 성도들이 공개한 묵상 (5개씩, 숫자 탭)
 * 하루 한 번 — 닫으면 이번 방문 동안 다시 안 뜨고, [오늘 하루 보지 않기]를 누르면 오늘은 안 뜸
 */
export default function TodayMeditationPopup() {
  const { openNew } = useMeditation();
  const [show, setShow] = useState(false);
  const [date, setDate] = useState("");
  const [word, setWord] = useState<TodayWord | null>(null);
  const [loading, setLoading] = useState(true);
  const [shared, setShared] = useState<SharedPage | null>(null);
  const [sharedLoading, setSharedLoading] = useState(false);
  const [showCommentary, setShowCommentary] = useState(false);
  const [fontIdx, setFontIdx] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async (d: string) => {
    setLoading(true);
    const w = await getTodayWord(d).catch(() => null);
    setWord(w);
    setShared(w?.shared ?? null);
    setLoading(false);
  }, []);

  const open = useCallback(
    (fromAuto: boolean) => {
      const t = todayKST();
      if (fromAuto) announce("open");
      setDate(t);
      setShowCommentary(false);
      setExpanded(null);
      setShow(true);
      load(t);
    },
    [load],
  );

  // 처음 들어올 때
  useEffect(() => {
    const t = todayKST();
    try {
      if (window.localStorage.getItem(HIDE_TODAY_KEY) === t) return announce("done");
      if (window.sessionStorage.getItem(CLOSED_SESSION_KEY) === "1") return announce("done");
    } catch {
      /* 저장 공간 사용 불가 — 그냥 표시 */
    }
    // 배너 팝업(송구영신 등)이 있으면 그것을 닫은 뒤에 열림
    afterBannerPopup(() => open(true));
  }, [open]);

  // [전체 보기]로 다시 열기
  useEffect(() => {
    const onOpen = () => open(false);
    window.addEventListener(OPEN_TODAY_WORD_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TODAY_WORD_EVENT, onOpen);
  }, [open]);

  const close = useCallback(() => {
    try {
      window.sessionStorage.setItem(CLOSED_SESSION_KEY, "1");
    } catch {
      /* 무시 */
    }
    setShow(false);
    announce("done");
  }, []);

  // 로그인·가입하러 갈 때: 돌아오면 다시 뜨도록 '이번 방문에서 닫음'은 남기지 않음
  const leave = useCallback(() => {
    setShow(false);
    announce("done");
  }, []);

  const hideToday = () => {
    try {
      window.localStorage.setItem(HIDE_TODAY_KEY, todayKST());
    } catch {
      /* 무시 */
    }
    close();
  };

  // Esc로 닫기, 뒤 페이지 스크롤 막기
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => {
      // 묵상 작성 창이 위에 열려 있으면 그 창이 먼저 닫힘
      if (e.key === "Escape" && !document.querySelector('[data-meditation-panel="open"]')) close();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [show, close]);

  const goPage = async (p: number) => {
    if (!date) return;
    setSharedLoading(true);
    const res = await getSharedPage(date, p).catch(() => null);
    if (res) setShared(res.items.length || p === 1 ? res : { ...res, total: shared?.total ?? 0 });
    setExpanded(null);
    setSharedLoading(false);
  };

  const writeMeditation = () => {
    openNew({
      date,
      passage: word?.reference ?? "",
      // 저장하거나 닫으면 내 묵상·나눔 목록을 새로
      onClosed: () => load(date),
    });
  };

  if (!show) return null;

  const dateLabel = date ? formatDate(kstIso(date)) : "";
  const total = shared?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = shared?.page ?? 1;
  const start = Math.floor((page - 1) / 10) * 10 + 1;
  const numbers = Array.from({ length: Math.min(10, pages - start + 1) }, (_, i) => start + i);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="today-word-title"
      onClick={close}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl animate-[slideUp_0.3s_ease-out] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 머리 */}
        <div className="shrink-0 bg-gradient-to-br from-brand-700 to-brand-500 px-5 pb-4 pt-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-brand-100">{dateLabel}</p>
              <h2 id="today-word-title" className="mt-0.5 text-xl font-bold">
                오늘의 말씀 묵상
              </h2>
              <p className="mt-1 text-lg font-semibold">{loading ? "…" : word?.reference || "본문이 아직 등록되지 않았습니다"}</p>
              {word?.title && <p className="text-sm text-brand-50">{word.title}</p>}
            </div>
            <button type="button" onClick={close} className="rounded-md p-1 text-white/80 hover:bg-white/10" aria-label="닫기">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>

        {/* 내용 (스크롤) */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {loading ? (
            <p className="px-5 py-10 text-center text-sm text-gray-400">말씀을 불러오는 중…</p>
          ) : (
            <>
              {/* 본문 */}
              <section aria-label="성경 본문" className="bg-brand-50/50 px-5 py-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-brand-800">오늘의 본문</p>
                  {word?.scripture && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
                        className="rounded-md border border-brand-200 bg-white px-2 py-0.5 text-xs text-gray-600"
                        aria-label="글자 작게"
                      >
                        가-
                      </button>
                      <button
                        type="button"
                        onClick={() => setFontIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
                        className="rounded-md border border-brand-200 bg-white px-2 py-0.5 text-xs text-gray-600"
                        aria-label="글자 크게"
                      >
                        가+
                      </button>
                    </div>
                  )}
                </div>
                {word?.scripture ? (
                  <div>
                    <ScriptureText text={word.scripture} fontSize={FONT_SIZES[fontIdx]} />
                    <p className="mt-2 text-right text-[11px] text-gray-400">개역개정</p>
                  </div>
                ) : (
                  <p className="rounded-xl bg-white px-4 py-5 text-center text-sm text-gray-500">오늘 본문 내용이 아직 준비되지 않았습니다.</p>
                )}
              </section>

              {/* 본문 해설 */}
              <section className="border-t border-gray-100 px-5 py-3">
                <button
                  type="button"
                  onClick={() => setShowCommentary((v) => !v)}
                  aria-expanded={showCommentary}
                  className="flex w-full items-center justify-between text-left"
                >
                  <span className="font-semibold text-gray-900">본문 해설</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${word?.commentary ? "bg-accent-500 text-brand-900" : "bg-gray-100 text-gray-500"}`}>
                    {showCommentary ? "접기" : "펼치기"}
                  </span>
                </button>
                {showCommentary && (
                  <div className="mt-3 whitespace-pre-line text-[16px] leading-8 text-gray-800">
                    {word?.commentary || <span className="text-sm text-gray-500">오늘의 본문 해설이 아직 등록되지 않았습니다.</span>}
                  </div>
                )}
              </section>

              {/* 나의 묵상 / 성도들의 묵상 */}
              <section className="border-t-4 border-brand-100 px-5 py-4">
                {word?.member === "approved" ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-gray-900">나의 묵상 노트</h3>
                      <Link href="/meditation/my" onClick={close} className="text-sm text-brand-700 hover:underline">
                        전체 기록 →
                      </Link>
                    </div>
                    {word.myNotes.length > 0 ? (
                      <ul className="mt-2 space-y-2">
                        {word.myNotes.map((n) => (
                          <li key={n.id} className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700">
                            <p className="line-clamp-2 whitespace-pre-line">{n.content}</p>
                            <p className="mt-1 text-xs text-gray-400">{n.is_public ? "성도들과 나눔" : "나만 보기"}</p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-gray-500">말씀을 읽고 마음에 주신 은혜를 기록해 보세요.</p>
                    )}
                    {word.myNotes.length === 0 && (
                    <button
                      type="button"
                      onClick={writeMeditation}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 font-bold text-white shadow-sm hover:bg-brand-700"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
                      </svg>
                      오늘의 묵상 기록하기
                    </button>
                    )}

                    {/* 성도들의 은혜 나눔 */}
                    <div className="mt-6 flex items-center justify-between gap-2">
                      <h3 className="font-bold text-gray-900">
                        성도들의 은혜 나눔 <span className="text-sm font-normal text-gray-500">{total}편</span>
                      </h3>
                      <Link href={`/meditation/shared?date=${date}`} onClick={close} className="text-sm text-brand-700 hover:underline">
                        댓글 보기 →
                      </Link>
                    </div>
                    {total === 0 ? (
                      <p className="mt-2 rounded-xl bg-gray-50 px-4 py-5 text-center text-sm text-gray-500">
                        오늘 나눈 묵상이 아직 없습니다. 묵상을 기록할 때 &apos;성도들과 은혜 나누기&apos;를 켜면 이곳에 보입니다.
                      </p>
                    ) : (
                      <ul className={`mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 ${sharedLoading ? "opacity-50" : ""}`}>
                        {shared?.items.map((m) => {
                          const isOpen = expanded === m.id;
                          return (
                            <li key={m.id}>
                              <button
                                type="button"
                                onClick={() => setExpanded(isOpen ? null : m.id)}
                                aria-expanded={isOpen}
                                className="block w-full px-4 py-3 text-left hover:bg-gray-50"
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

                    {/* 숫자 탭 */}
                    {pages > 1 && (
                      <nav className="mt-3 flex flex-wrap items-center justify-center gap-1 text-sm" aria-label="나눔 페이지">
                        {start > 1 && (
                          <button type="button" onClick={() => goPage(start - 1)} className="rounded-md px-2.5 py-1.5 text-gray-600 hover:bg-gray-100">
                            ‹
                          </button>
                        )}
                        {numbers.map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => goPage(n)}
                            disabled={sharedLoading}
                            aria-current={n === page ? "page" : undefined}
                            className={`min-w-8 rounded-md px-2.5 py-1.5 font-medium ${
                              n === page ? "bg-brand-600 text-white" : "text-gray-700 hover:bg-gray-100"
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                        {start + 10 <= pages && (
                          <button type="button" onClick={() => goPage(start + 10)} className="rounded-md px-2.5 py-1.5 text-gray-600 hover:bg-gray-100">
                            ›
                          </button>
                        )}
                      </nav>
                    )}
                  </>
                ) : (
                  <MemberGuide member={word?.member ?? "guest"} onNavigate={leave} />
                )}
              </section>
            </>
          )}
        </div>

        {/* 아래 */}
        <div className="flex shrink-0 border-t border-gray-100 text-sm text-gray-500">
          <button type="button" onClick={hideToday} className="flex-1 py-3.5 hover:bg-gray-50">
            오늘 하루 보지 않기
          </button>
          <span className="w-px bg-gray-100" />
          <button type="button" onClick={close} className="flex-1 py-3.5 font-semibold text-gray-700 hover:bg-gray-50">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

/** 로그인 전·승인 전 안내 */
function MemberGuide({ member, onNavigate }: { member: TodayWord["member"]; onNavigate: () => void }) {
  if (member === "pending") {
    return (
      <p className="rounded-xl bg-gray-50 px-4 py-4 text-sm leading-6 text-gray-600">
        가입 승인을 기다리고 있습니다. 승인되면 이곳에서 묵상을 기록하고 성도들이 나눈 묵상을 볼 수 있습니다.
      </p>
    );
  }
  if (member === "registry") {
    return (
      <div className="space-y-3 text-sm text-gray-600">
        <p>교적카드를 작성하고 승인을 받으면 묵상을 기록하고 성도들이 나눈 묵상을 볼 수 있습니다.</p>
        <Link href="/signup" onClick={onNavigate} className="block rounded-xl bg-brand-600 px-5 py-3 text-center font-bold text-white hover:bg-brand-700">
          교적카드 작성하기
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-3 text-sm text-gray-600">
      <p className="leading-6">
        로그인하면 <b className="text-gray-900">나의 묵상 노트</b>를 기록하고, 다른 성도들이 나눈 <b className="text-gray-900">은혜 나눔</b>도 볼 수 있습니다.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Link href="/login?next=/" onClick={onNavigate} className="rounded-xl bg-brand-600 px-4 py-3 text-center font-bold text-white hover:bg-brand-700">
          로그인
        </Link>
        <Link href="/signup" onClick={onNavigate} className="rounded-xl border border-brand-200 px-4 py-3 text-center font-semibold text-brand-700 hover:bg-brand-50">
          회원가입
        </Link>
      </div>
    </div>
  );
}
