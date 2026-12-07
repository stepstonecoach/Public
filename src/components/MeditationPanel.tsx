"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { saveMeditation } from "@/lib/actions/meditation";
import {
  clearDraft,
  openScripturePopup,
  REOPEN_PARAM,
  saveDraft,
  type MeditationDraft,
} from "@/lib/meditationDraft";
import { church } from "@/data/church";
import { inputClass } from "@/components/ui";

type Props = {
  open: boolean;
  initial: MeditationDraft;
  onClose: () => void;
  /** 저장 성공 시 (토스트는 부모가 띄움) */
  onSaved: (message: string) => void;
  /** 저장 실패 시 */
  onError: (message: string) => void;
};

/** 화면 오른쪽에서 열리는 묵상 작성 패널 */
export default function MeditationPanel({ open, initial, onClose, onSaved, onError }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const uid = useId();
  const [draft, setDraft] = useState<MeditationDraft>(initial);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [pending, startTransition] = useTransition();
  const contentField = useRef<HTMLTextAreaElement>(null);

  // 열릴 때마다 초기값으로
  useEffect(() => {
    if (open) {
      setDraft(initial);
      setPopupBlocked(false);
      // PC에서만 입력칸에 커서를 둠 (휴대폰에서는 키보드·달력이 바로 뜨지 않게)
      if (window.matchMedia("(min-width: 640px)").matches) {
        setTimeout(() => contentField.current?.focus(), 250);
      }
    }
  }, [open, initial]);

  // 입력할 때마다 임시 저장
  useEffect(() => {
    if (open) saveDraft(draft);
  }, [open, draft]);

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

  const onOpenScripture = () => setPopupBlocked(!openScripturePopup(church.suUrl));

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
        // 작성 내용은 이미 임시 저장됨 → 로그인 후 이 화면으로 돌아와 패널을 다시 엶
        const back = `${pathname}?${REOPEN_PARAM}=1`;
        router.push(`/login?next=${encodeURIComponent(back)}`);
        return;
      }
      onError(res.message);
    });
  };

  const titleId = `${uid}-title`;

  return (
    <div className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open} inert={!open}>
      {/* 배경 — 실수로 닫히지 않도록 클릭으로는 닫지 않음 */}
      <div className={`absolute inset-0 bg-black/30 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`absolute inset-y-0 right-0 flex w-full max-w-full flex-col bg-white shadow-2xl transition-transform duration-300 ease-out sm:max-w-lg ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* 머리 */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 id={titleId} className="text-lg font-bold text-gray-900">
            {draft.id ? "묵상 수정하기" : "오늘의 말씀 묵상"}
          </h2>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100" aria-label="닫기">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {/* 성서유니온 본문 열기 */}
            <div className="rounded-2xl bg-gradient-to-r from-brand-600 to-brand-500 p-4 text-white">
              <button
                type="button"
                onClick={onOpenScripture}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-base font-bold text-brand-800 shadow-sm hover:bg-brand-50"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z" />
                  <path d="M19 19v2H6" />
                </svg>
                성서유니온 오늘의 본문 열기
              </button>
              <p className="mt-2 text-center text-xs text-brand-50">
                왼쪽 창에서 본문을 읽으면서 이 창에 묵상을 적어 보세요.
              </p>
              {popupBlocked && (
                <p className="mt-2 rounded-lg bg-white/15 px-3 py-2 text-center text-xs">
                  팝업이 차단되었습니다.{" "}
                  <a href={church.suUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                    여기를 눌러 새 창으로 열기
                  </a>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">묵상 날짜</span>
                <input
                  type="date"
                  required
                  value={draft.date}
                  onChange={(e) => set("date", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">오늘의 본문</span>
                <input
                  value={draft.passage}
                  onChange={(e) => set("passage", e.target.value)}
                  placeholder="예: 창세기 1:1-10"
                  maxLength={200}
                  className={inputClass}
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                나의 묵상 <span className="text-red-500">*</span>
              </span>
              <textarea
                ref={contentField}
                required
                value={draft.content}
                onChange={(e) => set("content", e.target.value)}
                rows={10}
                maxLength={20000}
                placeholder={"말씀을 통해 깨달은 것, 마음에 남는 구절, 오늘 삶에 적용할 것을 적어 보세요."}
                className={`${inputClass} min-h-[14rem] leading-7`}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                오늘의 기도 <span className="text-xs font-normal text-gray-400">(선택)</span>
              </span>
              <textarea
                value={draft.prayer}
                onChange={(e) => set("prayer", e.target.value)}
                rows={3}
                maxLength={5000}
                className={`${inputClass} leading-7`}
              />
            </label>

            {/* 공개 여부 */}
            <div className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {draft.isPublic ? "성도들과 은혜 나누기" : "나만 보기"}
                </p>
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
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  draft.isPublic ? "bg-leaf-500" : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    draft.isPublic ? "translate-x-[22px]" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-gray-400">작성 중인 내용은 이 기기에 자동으로 임시 저장됩니다.</p>
          </div>

          {/* 저장 */}
          <div className="flex gap-2 border-t border-gray-100 px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              닫기
            </button>
            <button
              type="submit"
              disabled={pending || !draft.content.trim()}
              className="flex-1 rounded-lg bg-brand-600 px-4 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:bg-brand-300"
            >
              {pending ? "저장 중…" : draft.id ? "수정 저장" : "묵상 저장"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
