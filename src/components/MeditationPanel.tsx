"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { saveMeditation } from "@/lib/actions/meditation";
import { getReading, type ReadingView } from "@/lib/actions/reading";
import { clearDraft, openScripturePopup, REOPEN_PARAM, saveDraft, type MeditationDraft } from "@/lib/meditationDraft";
import { isValidDate } from "@/lib/meditations";
import { church } from "@/data/church";
import { inputClass } from "@/components/ui";

type Props = {
  open: boolean;
  initial: MeditationDraft;
  /** 버튼을 눌렀을 때 성서유니온 팝업이 차단되었는지 */
  scriptureBlocked?: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
};

const FONT_SIZES = [15, 17, 19, 21];

/**
 * 묵상 창 — 위: 성경 본문(따로 스크롤) / 아래: 나의 묵상 기록(따로 스크롤)
 * PC: 화면 오른쪽 패널, 휴대폰: 전체 화면
 */
export default function MeditationPanel({ open, initial, scriptureBlocked = false, onClose, onSaved, onError }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const uid = useId();
  const [draft, setDraft] = useState<MeditationDraft>(initial);
  const [blocked, setBlocked] = useState(scriptureBlocked);
  const [reading, setReading] = useState<ReadingView | null>(null);
  const [loadingReading, setLoadingReading] = useState(false);
  const [fontIdx, setFontIdx] = useState(1);
  const [pending, startTransition] = useTransition();
  const contentField = useRef<HTMLTextAreaElement>(null);

  // 열릴 때마다 초기값으로
  useEffect(() => {
    if (!open) return;
    setDraft(initial);
    setBlocked(scriptureBlocked);
    if (window.matchMedia("(min-width: 640px)").matches) {
      setTimeout(() => contentField.current?.focus(), 250);
    }
  }, [open, initial, scriptureBlocked]);

  // 입력할 때마다 임시 저장
  useEffect(() => {
    if (open) saveDraft(draft);
  }, [open, draft]);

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

  const onOpenScripture = () => setBlocked(!openScripturePopup(church.suUrl));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveDraft(draft);
    startTransition(async () => {
      const res = await saveMeditation(draft);
      if (res.ok) {
        clearDraft(draft.id);
        onSaved(res.message);
        onClose();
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
    <div className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open} inert={!open}>
      <div className={`absolute inset-0 bg-black/30 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl transition-transform duration-300 ease-out sm:max-w-lg ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* 머리 */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-4 py-3">
          <h2 id={titleId} className="text-base font-bold text-gray-900">
            {draft.id ? "묵상 수정하기" : "오늘의 말씀 묵상"}
          </h2>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100" aria-label="닫기">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {/* ── 위: 성경 본문 (따로 스크롤) ── */}
        <section aria-label="성경 본문" className="flex min-h-0 basis-[45%] flex-col border-b-4 border-brand-100 bg-brand-50/50">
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
              <button
                type="button"
                onClick={onOpenScripture}
                className="rounded-md bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-700"
              >
                성서유니온 ↗
              </button>
            </div>
          </div>
          {blocked && (
            <p className="mx-4 mt-2 rounded-lg bg-accent-100 px-3 py-2 text-xs text-accent-700">
              팝업이 차단되었습니다.{" "}
              <a href={church.suUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                여기를 눌러 성서유니온 오늘의 본문 열기
              </a>
            </p>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
            {loadingReading ? (
              <p className="text-sm text-gray-400">본문을 불러오는 중…</p>
            ) : reading?.scripture ? (
              <div className="whitespace-pre-line leading-8 text-gray-800" style={{ fontSize }}>
                {reading.scripture}
                <p className="mt-3 text-right text-[11px] text-gray-400">개역개정</p>
              </div>
            ) : (
              <ScriptureFallback access={reading?.access ?? "none"} hasReference={!!reading?.reference} onOpen={onOpenScripture} />
            )}
          </div>
        </section>

        {/* ── 아래: 나의 묵상 기록 (따로 스크롤) ── */}
        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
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

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-800">
                나의 묵상 <span className="text-red-500">*</span>
              </span>
              <textarea
                ref={contentField}
                required
                value={draft.content}
                onChange={(e) => set("content", e.target.value)}
                rows={7}
                maxLength={20000}
                placeholder={"말씀을 통해 깨달은 것, 마음에 남는 구절, 오늘 삶에 적용할 것을 적어 보세요."}
                className={`${inputClass} min-h-[9rem] leading-7`}
              />
            </label>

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

            <div className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2.5">
              <div>
                <p className="text-sm font-semibold text-gray-900">{draft.isPublic ? "성도들과 은혜 나누기" : "나만 보기"}</p>
                <p className="text-xs text-gray-500">
                  {draft.isPublic ? "승인된 성도들이 이 묵상을 볼 수 있습니다." : "나만 볼 수 있습니다."}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.isPublic}
                aria-label="성도들과 은혜 나누기"
                onClick={() => set("isPublic", !draft.isPublic)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${draft.isPublic ? "bg-leaf-500" : "bg-gray-300"}`}
              >
                <span
                  className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    draft.isPublic ? "translate-x-[22px]" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
            <p className="text-[11px] text-gray-400">작성 중인 내용은 이 기기에 자동으로 임시 저장됩니다.</p>
          </div>

          <div className="flex shrink-0 gap-2 border-t border-gray-100 px-4 py-3">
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
      </aside>
    </div>
  );
}

/** 본문 내용을 보여 줄 수 없을 때 안내 */
function ScriptureFallback({
  access,
  hasReference,
  onOpen,
}: {
  access: ReadingView["access"];
  hasReference: boolean;
  onOpen: () => void;
}) {
  const message =
    access === "full"
      ? hasReference
        ? "이 날짜의 본문 내용이 아직 등록되지 않았습니다."
        : "이 날짜의 본문이 아직 등록되지 않았습니다."
      : "로그인한 성도는 이곳에서 본문을 함께 볼 수 있습니다.";
  return (
    <div className="space-y-3 text-sm text-gray-600">
      <p>{message} 성서유니온 오늘의 본문을 열어 읽으면서 아래에 묵상을 적어 보세요.</p>
      <button
        type="button"
        onClick={onOpen}
        className="w-full rounded-xl bg-white px-4 py-3 font-semibold text-brand-800 shadow-sm ring-1 ring-brand-200 hover:bg-brand-50"
      >
        성서유니온 오늘의 본문 열기
      </button>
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
