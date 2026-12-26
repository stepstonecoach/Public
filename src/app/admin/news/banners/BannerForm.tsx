"use client";

import { useActionState, useState, type ReactNode } from "react";
import { saveBanner } from "@/lib/actions/banners";
import { BANNER_THEMES, BannerArt, type BannerRow, type BannerTheme } from "@/components/BannerCard";
import { Button, Notice, inputClass } from "@/components/ui";

type Draft = Omit<BannerRow, "id" | "start_date" | "end_date"> & { start_date: string; end_date: string; active: boolean };

const EMPTY: Draft = {
  theme: "night",
  kicker: "",
  title: "",
  subtitle: "",
  when_text: "",
  where_text: "",
  extra: "",
  button_label: "오시는 길 보기",
  button_href: "/location",
  start_date: "",
  end_date: "",
  active: true,
};

/** 배너 팝업 만들기 — 문구를 넣으면 오른쪽 미리보기가 바로 바뀜 */
export default function BannerForm({ init }: { init?: BannerRow & { active: boolean } }) {
  const [state, action, pending] = useActionState(saveBanner, null);
  const [d, setD] = useState<Draft>(
    init ? { ...init, start_date: init.start_date ?? "", end_date: init.end_date ?? "" } : EMPTY,
  );
  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setD((v) => ({ ...v, [k]: e.target.value }));
  const t = BANNER_THEMES[d.theme];

  return (
    <div className="flex flex-wrap items-start gap-6">
      <form action={action} className="min-w-0 flex-[999_1_480px] space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
        {init && <input type="hidden" name="id" value={init.id} />}
        <input type="hidden" name="theme" value={d.theme} />
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-gray-700">색 테마</legend>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(BANNER_THEMES) as BannerTheme[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setD((v) => ({ ...v, theme: k }))}
                aria-pressed={d.theme === k}
                className={`flex min-h-12 items-center gap-2 rounded-xl px-2.5 text-left text-sm ${d.theme === k ? "border-2 border-brand-600 bg-brand-50 font-bold text-brand-800" : "border border-gray-300 bg-white text-gray-700"}`}
              >
                <span className="h-6 w-6 shrink-0 rounded-full border-2" style={{ background: BANNER_THEMES[k].bg, borderColor: BANNER_THEMES[k].accent }} />
                <span>
                  {BANNER_THEMES[k].name}
                  <span className="block text-[11px] font-normal text-gray-500">{BANNER_THEMES[k].hint}</span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2">
          <L label="위쪽 작은 글씨" hint="예: 2026 — 2027">
            <input name="kicker" value={d.kicker} onChange={set("kicker")} maxLength={40} className={inputClass} />
          </L>
          <L label="제목" required>
            <input name="title" value={d.title} onChange={set("title")} maxLength={40} required className={inputClass} placeholder="예: 송구영신예배" />
          </L>
        </div>
        <L label="한두 줄 문구">
          <textarea name="subtitle" value={d.subtitle} onChange={set("subtitle")} maxLength={200} rows={2} className={inputClass} />
        </L>
        <div className="grid gap-3 sm:grid-cols-2">
          <L label="일시">
            <input name="when_text" value={d.when_text} onChange={set("when_text")} maxLength={60} className={inputClass} placeholder="예: 12월 31일(목) 저녁 8시" />
          </L>
          <L label="장소">
            <input name="where_text" value={d.where_text} onChange={set("where_text")} maxLength={60} className={inputClass} placeholder="예: 그레이스홀" />
          </L>
        </div>
        <L label="덧붙일 말 (선택)">
          <textarea name="extra" value={d.extra} onChange={set("extra")} maxLength={300} rows={2} className={inputClass} />
        </L>
        <div className="grid gap-3 sm:grid-cols-2">
          <L label="버튼 글자 (비우면 버튼 없음)">
            <input name="button_label" value={d.button_label} onChange={set("button_label")} maxLength={30} className={inputClass} />
          </L>
          <L label="버튼 연결 주소" hint="/location 오시는 길, /guide 예배 안내">
            <input name="button_href" value={d.button_href} onChange={set("button_href")} maxLength={300} className={inputClass} />
          </L>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <L label="보이기 시작 (비우면 바로)">
            <input type="date" name="start_date" value={d.start_date} onChange={set("start_date")} className={inputClass} />
          </L>
          <L label="보이기 끝 (비우면 계속)">
            <input type="date" name="end_date" value={d.end_date} onChange={set("end_date")} className={inputClass} />
          </L>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-800">
          <input type="checkbox" name="active" checked={d.active} onChange={(e) => setD((v) => ({ ...v, active: e.target.checked }))} className="h-4 w-4 accent-brand-600" />
          첫 화면에 띄우기 (끄면 저장만 해 둠)
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "저장 중…" : "배너 저장"}
          </Button>
          <Notice state={state} />
        </div>
      </form>

      <section aria-label="미리보기" className="w-full max-w-sm flex-[1_1_320px]">
        <p className="mb-2 text-sm font-semibold text-gray-600">미리보기 (휴대폰)</p>
        <div className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-black/5">
          <div className="relative overflow-hidden px-6 pb-6 pt-7" style={{ background: t.bg, color: t.fg }}>
            <BannerArt theme={d.theme} />
            <div className="relative">
              {d.kicker && (
                <p className="text-[13px] font-bold tracking-[0.08em]" style={{ color: t.accent }}>
                  {d.kicker}
                </p>
              )}
              <p className="mt-2.5 text-[30px] font-black leading-tight tracking-tight">{d.title || "제목"}</p>
              {d.subtitle && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed opacity-90">{d.subtitle}</p>}
            </div>
          </div>
          <div className="space-y-2.5 px-6 pb-2 pt-5 text-[15px]">
            {d.when_text && <P label="일시" color={t.label} text={d.when_text} strong />}
            {d.where_text && <P label="장소" color={t.label} text={d.where_text} strong />}
            {d.extra && <P label="함께" color={t.label} text={d.extra} />}
            {d.button_label && (
              <div className="mt-1 flex min-h-12 items-center justify-center rounded-2xl font-bold" style={{ background: t.btnBg, color: t.btnFg }}>
                {d.button_label}
              </div>
            )}
          </div>
          <div className="mt-3 flex border-t border-gray-100 text-sm">
            <span className="flex-1 py-3.5 text-center text-gray-500">오늘 하루 보지 않기</span>
            <span className="flex-1 py-3.5 text-center font-semibold text-gray-800">닫기</span>
          </div>
        </div>
      </section>
    </div>
  );
}

function L({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-gray-700">
      {label}
      {required && <span className="ml-0.5 text-red-500">*</span>}
      {hint && <span className="ml-1.5 text-xs font-normal text-gray-500">{hint}</span>}
      <span className="mt-1 block font-normal">{children}</span>
    </label>
  );
}

function P({ label, color, text, strong }: { label: string; color: string; text: string; strong?: boolean }) {
  return (
    <div className="flex items-start gap-3.5">
      <b className="w-10 shrink-0 text-[13px]" style={{ color }}>
        {label}
      </b>
      <span className={`whitespace-pre-line ${strong ? "font-bold text-gray-900" : "leading-relaxed text-gray-700"}`}>{text}</span>
    </div>
  );
}
