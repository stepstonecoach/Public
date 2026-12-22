"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { planMonth, PLAN_TOTAL } from "@/data/readingPlan";
import { toggleReading } from "@/lib/actions/talents";
import type { TalentSummary } from "@/lib/talents";
import { showTalentPopup } from "@/components/TalentPopup";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export default function ReadingBoard({
  initialChecked,
  initialSummary,
  initialMonth,
}: {
  initialChecked: string[];
  initialSummary: TalentSummary;
  initialMonth: number;
}) {
  const [checked, setChecked] = useState(() => new Set(initialChecked));
  const [summary, setSummary] = useState(initialSummary);
  const [month, setMonth] = useState(initialMonth);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [, startTransition] = useTransition();

  const rows = useMemo(() => planMonth(month), [month]);
  const monthDone = rows.filter((r) => checked.has(r.key)).length;
  const done = checked.size;
  const pct = Math.round((done / PLAN_TOTAL) * 100);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2400);
  };

  const toggle = (key: string) => {
    if (busy) return;
    const next = !checked.has(key);
    // 화면은 바로 바꾸고, 실패하면 되돌림
    setChecked((s) => {
      const n = new Set(s);
      if (next) n.add(key);
      else n.delete(key);
      return n;
    });
    setBusy(key);
    startTransition(async () => {
      const res = await toggleReading(key, next);
      setBusy(null);
      if (!res.ok) {
        setChecked((s) => {
          const n = new Set(s);
          if (next) n.delete(key);
          else n.add(key);
          return n;
        });
        flash(res.message);
        return;
      }
      if (res.summary) setSummary(res.summary);
      if (next && res.earned && res.summary) {
        showTalentPopup({
          what: `${res.label} 읽음`,
          total: res.summary.total,
          statLabel: "읽은 본문",
          statValue: `${res.summary.reading} / ${PLAN_TOTAL}`,
          tone: "leaf",
        });
      } else if (!next) {
        flash(`${res.label} 체크를 풀어 1달란트가 빠졌어요`);
      }
    });
  };

  return (
    <div>
      {/* 진도·달란트 */}
      <section className="rounded-2xl border border-brand-100 bg-white p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-bold text-gray-900">내 진도</h2>
          <Link href="/talents" className="rounded-full bg-accent-100 px-3 py-1 text-sm font-bold text-accent-700 hover:bg-accent-300/40">
            올해 달란트 {summary.total}
          </Link>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-leaf-100" role="progressbar" aria-valuemin={0} aria-valuemax={PLAN_TOTAL} aria-valuenow={done} aria-label="성경일독 진도">
          <div className="h-full rounded-full bg-leaf-500 transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 text-sm font-semibold text-leaf-700">
          {done} / {PLAN_TOTAL} 본문 · {pct}%
        </p>
        <p className="mt-1 text-xs text-gray-500">새해(1월 1일)가 되면 체크와 달란트가 새로 시작됩니다.</p>
      </section>

      {/* 월 선택 */}
      <nav aria-label="월 선택" className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {MONTHS.map((m) => {
          const on = m === month;
          const all = planMonth(m);
          const full = all.every((r) => checked.has(r.key));
          return (
            <button
              key={m}
              type="button"
              onClick={() => setMonth(m)}
              aria-pressed={on}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-bold ${
                on ? "border-brand-700 bg-brand-700 text-white" : full ? "border-leaf-500 bg-leaf-100 text-leaf-700" : "border-brand-100 bg-white text-brand-700 hover:bg-brand-50"
              }`}
            >
              {m}월{full && !on ? " ✓" : ""}
            </button>
          );
        })}
      </nav>

      <p className="mt-3 text-sm text-gray-600">
        {month}월 일독표 · 체크 {monthDone} / {rows.length}
      </p>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {rows.map((r) => {
          const on = checked.has(r.key);
          return (
            <li key={r.key}>
              <button
                type="button"
                onClick={() => toggle(r.key)}
                aria-pressed={on}
                disabled={busy === r.key}
                className={`flex min-h-12 w-full items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left ${
                  on ? "border-leaf-500/50 bg-leaf-100 text-leaf-700" : "border-brand-100 bg-white text-gray-900 hover:bg-brand-50"
                }`}
              >
                <span className="w-9 shrink-0 text-sm text-gray-500">{r.day}일</span>
                <span className="flex-1 font-semibold">{r.label}</span>
                <span
                  className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg border-2 ${
                    on ? "border-leaf-500 bg-leaf-500 text-white" : "border-gray-300 bg-white text-transparent"
                  }`}
                  aria-hidden
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M5 12.5l4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-6 z-[80] mx-auto max-w-sm rounded-xl bg-gray-900 px-4 py-3 text-center text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
