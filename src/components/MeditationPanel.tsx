"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import ScriptureText from "@/components/ScriptureText";
import SharedMeditationList from "@/components/SharedMeditationList";
import { usePathname, useRouter } from "next/navigation";
import { saveMeditation } from "@/lib/actions/meditation";
import { showTalentPopup } from "@/components/TalentPopup";
import { getReading, type ReadingView } from "@/lib/actions/reading";
import { clearDraft, REOPEN_PARAM, saveDraft, type MeditationDraft } from "@/lib/meditationDraft";
import { isValidDate } from "@/lib/meditations";
import { inputClass } from "@/components/ui";

type Props = {
  open: boolean;
  initial: MeditationDraft;
  /** 첫 화면에서 저절로 뜬 경우 — [오늘 하루 보지 않기] */
  onHideToday?: () => void;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
};

const FONT_SIZES = [15, 17, 19, 21];

/**
 * 묵상 창 — 위: 성경 본문(따로 스크롤) / 아래: 나의 묵상 기록(따로 스크롤)
 * 휴대폰: 전체 화면(위·아래) / 태블릿: 오른쪽 패널(위·아래)
 * PC(넓은 화면): 왼쪽 성경 본문 | 오른쪽 위 나의 묵상 노트, 오른쪽 아래 성도들의 은혜 나눔
 */
export default function MeditationPanel({ open, initial, onHideToday, onClose, onSaved, onError }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const uid = useId();
  const [draft, setDraft] = useState<MeditationDraft>(initial);
  const [reading, setReading] = useState<ReadingView | null>(null);
  const [loadingReading, setLoadingReading] = useState(false);
  const [fontIdx, setFontIdx] = useState(1);
  const [pending, startTransition] = useTransition();
  const contentField = useRef<HTMLTextAreaElement>(null);

  // 열릴 때마다 초기값으로
  useEffect(() => {
    if (!open) return;
    setDraft(initial);
    if (window.matchMedia("(min-width: 640px)").matches) {
      setTimeout(() => contentField.current?.focus(), 250);
    }
  }, [open, initial]);

  // 입력할 때마다 임시 저장 — 이 창에서 실제로 글을 고쳤을 때만
  // (다른 탭에 열려 있던 창이 본문 범위만 채우면서 이미 저장한 글을 임시 저장으로 되살리지 않도록)
  useEffect(() => {
    if (!open) return;
    if (draft.content === initial.content && draft.prayer === initial.prayer && draft.isPublic === initial.isPublic) return;
    saveDraft(draft);
  }, [open, draft, initial]);

  // 날짜가 정해지면 그날의 본문 불러오기
  useEffect(() => {
    if (!open || !isValidDate(draft.date)) return;
    let alive = true;
    setLoadingReading(true);
    getReading(draft.date)
      .then((r) => {
        if (!alive) return;
        setReading(r);
        // 본문 제목이 비어 있으면 등록된 본문 범위로 채움
        if (r?.reference) setDraft((d) => (d.passage ? d : { ...d, passage: r.reference }));
      })
      .catch(() => {
        if (alive) setReading(null);
      })
      .finally(() => {
        if (alive) setLoadingReading(false);
      });
    return () => {
      alive = false;
    };
  }, [open, draft.date]);

  // Esc로 닫기, 열려 있는 동안 뒤 페이지 스크롤 막기
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const set = <K extends keyof MeditationDraft>(key: K, value: MeditationDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveDraft(draft);
    startTransition(async () => {
      const res = await saveMeditation(draft);
      if (res.ok) {
        clearDraft(draft.id);
        onSaved(res.message);
        onClose();
        if (res.talent?.earned) {
          const [, m, d] = res.talent.date.split("-").map(Number);
          showTalentPopup({
            what: `${m}월 ${d}일 묵상 노트를 남겼어요`,
            total: res.talent.summary.total,
            statLabel: "묵상 노트",
            statValue: `${res.talent.summary.meditation}일`,
            tone: "brand",
          });
        }
        router.refresh();
        return;
      }
      if (res.code === "auth") {
        router.push(`/login?next=${encodeURIComponent(`${pathname}?${REOPEN_PARAM}=1`)}`);
        return;
      }
      onError(res.message);
    });
  };

  const titleId = `${uid}-title`;
  const fontSize = FONT_SIZES[fontIdx];

  return (
    <div
      className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
      inert={!open}
      data-meditation-panel={open ? "open" : "closed"}
    >
      <div className={`absolute inset-0 bg-black/30 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl transition-transform duration-300 ease-out sm:max-w-lg lg:inset-6 lg:w-auto lg:max-w-none lg:overflow-hidden lg:rounded-2xl ${
          open ? "translate-x-0" : "translate-x-full lg:translate-x-[calc(100%+3rem)]"
        }`}
      >
        {/* 머리 */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 id={titleId} className="text-base font-bold text-gray-900">
            {draft.id ? "묵상 수정하기" : "오늘의 말씀 묵상"}
          </h2>
          <div className="flex items-center gap-1">
          {onHideToday && (
            <button type="button" onClick={onHideToday} className="rounded-md px-2 py-1 text-xs text-gray-500 hover:bg-gray-100">
              오늘 하루 보지 않기
            </button>
          )}
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100" aria-label="닫기">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-2">
        {/* ── 위(PC: 왼쪽): 성경 본문 (따로 스크롤) ── */}
        <section aria-label="성경 본문" className="flex min-h-0 basis-[45%] flex-col border-b-4 border-brand-100 bg-brand-50/50 lg:border-b-0 lg:border-r-4">
          <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-accent-700">오늘의 본문</p>
              <p className="truncate font-bold text-brand-900">{reading?.reference || draft.passage || "본문 범위 미등록"}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {reading?.scripture && (
                <>
                  <button
                    type="button"
                    onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
                    className="rounded-md border border-brand-200 bg-white px-2 py-1 text-xs text-gray-600"
                    aria-label="글자 작게"
                  >
                    가-
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
                    className="rounded-md border border-brand-200 bg-white px-2 py-1 text-xs text-gray-600"
                    aria-label="글자 크게"
                  >
                    가+
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
            {loadingReading ? (
              <p className="text-sm text-gray-400">본문을 불러오는 중…</p>
            ) : reading?.scripture ? (
              <div>
                <ScriptureText text={reading.scripture} fontSize={fontSize} />
                <p className="mt-3 text-right text-[11px] text-gray-400">개역개정</p>
              </div>
            ) : (
              <ScriptureFallback access={reading?.access ?? "none"} hasReference={!!reading?.reference} />
            )}
          </div>
        </section>

        {/* ── 아래(PC: 오른쪽): 나의 묵상 기록 + (PC) 성도들의 은혜 나눔 ── */}
        <div className="flex min-h-0 flex-1 flex-col">
        <form id={`${uid}-form`} onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col lg:basis-[70%]">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3">
            <div className="grid grid-cols-[auto_1fr] gap-2">
              <input
                type="date"
                required
                value={draft.date}
                onChange={(e) => set("date", e.target.value)}
                className={`${inputClass} py-1.5 text-sm`}
                aria-label="묵상 날짜"
              />
              <input
                value={draft.passage}
                onChange={(e) => set("passage", e.target.value)}
                placeholder="본문 제목 (예: 창세기 1:1-10)"
                maxLength={200}
                aria-label="오늘의 본문 제목"
                className={`${inputClass} py-1.5 text-sm`}
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor={`${uid}-content`} className="text-sm font-semibold text-gray-800">
                  나의 묵상 <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.isPublic}
                  onClick={() => set("isPublic", !draft.isPublic)}
                  title={draft.isPublic ? "승인된 성도들이 이 묵상을 볼 수 있습니다." : "나만 볼 수 있습니다."}
                  className="flex items-center gap-2 rounded-full py-0.5 pl-2 text-xs font-semibold text-gray-700"
                >
                  {draft.isPublic ? "성도들과 나누기" : "나만 보기"}
                  <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${draft.isPublic ? "bg-leaf-500" : "bg-gray-300"}`}>
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        draft.isPublic ? "translate-x-[18px]" : "translate-x-0.5"
                      }`}
                    />
                  </span>
                </button>
              </div>
              <textarea
                id={`${uid}-content`}
                ref={contentField}
                required
                value={draft.content}
                onChange={(e) => set("content", e.target.value)}
                rows={7}
                maxLength={20000}
                placeholder={"말씀을 통해 깨달은 것, 마음에 남는 구절, 오늘 삶에 적용할 것을 적어 보세요."}
                className={`${inputClass} min-h-[9rem] leading-7 lg:min-h-[14rem]`}
              />
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-800">
                오늘의 기도 <span className="text-xs font-normal text-gray-400">(선택)</span>
              </span>
              <textarea
                value={draft.prayer}
                onChange={(e) => set("prayer", e.target.value)}
                rows={2}
                maxLength={5000}
                className={`${inputClass} leading-7`}
              />
            </label>

            <p className="text-[11px] text-gray-400">
              {draft.isPublic ? "승인된 성도들이 이 묵상을 볼 수 있습니다. " : "나만 볼 수 있습니다. "}작성 중인 내용은 이 기기에 자동으로 임시 저장됩니다.
            </p>
          </div>

          <div className="flex shrink-0 gap-2 border-t border-gray-100 px-4 py-3 lg:hidden">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              닫기
            </button>
            <button
              type="submit"
              disabled={pending || !draft.content.trim()}
              className="flex-1 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:bg-brand-300"
            >
              {pending ? "저장 중…" : draft.id ? "수정 저장" : "묵상 저장"}
            </button>
          </div>
        </form>

        {/* PC: 오른쪽 아래 — 그날 성도들이 공개한 묵상 */}
        {open && isValidDate(draft.date) && (
          <section aria-label="성도들의 은혜 나눔" className="hidden min-h-0 basis-[30%] flex-col border-t-4 border-leaf-100 bg-leaf-100/40 lg:flex">
            <SharedMeditationList date={draft.date} onNavigate={onClose} />
          </section>
        )}
                  {/* PC: 저장 버튼은 나눔 영역 아래 (form 속성으로 위 기록 칸과 연결) */}
          <div className="hidden shrink-0 gap-2 border-t border-gray-100 px-4 py-3 lg:flex">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              닫기
            </button>
            <button
              type="submit"
              form={`${uid}-form`}
              disabled={pending || !draft.content.trim()}
              className="flex-1 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:bg-brand-300"
            >
              {pending ? "저장 중…" : draft.id ? "수정 저장" : "묵상 저장"}
            </button>
          </div>
        </div>
        </div>
      </aside>
    </div>
  );
}

/** 본문 내용을 보여 줄 수 없을 때 안내 */
function ScriptureFallback({
  access,
  hasReference,
}: {
  access: ReadingView["access"];
  hasReference: boolean;
}) {
  const message =
    access === "full"
      ? hasReference
        ? "이 날짜의 본문 내용이 아직 등록되지 않았습니다."
        : "이 날짜의 본문이 아직 등록되지 않았습니다."
      : "로그인한 성도는 이곳에서 본문을 함께 볼 수 있습니다.";
  return (
    <div className="space-y-3 text-sm text-gray-600">
      <p>{message}</p>
      {access !== "full" && (
        <p className="text-center text-xs">
          <Link href="/login" className="text-brand-700 underline">
            로그인하기
          </Link>
        </p>
      )}
    </div>
  );
}
