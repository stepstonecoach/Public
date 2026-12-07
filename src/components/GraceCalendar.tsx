"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CalendarGrid from "@/components/CalendarGrid";
import { monthRange } from "@/lib/calendar";
import { shiftMonth } from "@/lib/meditations";
import { createClient } from "@/lib/supabase/client";
import type { CalendarEvent, SundayDuty } from "@/lib/types";

const todayKST = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());

/** 첫 화면 '그레이스 달력' — 월을 넘기면 그 달 일정을 불러옴. 관리자는 날짜를 눌러 바로 수정 */
export default function GraceCalendar() {
  const [today, setToday] = useState("");
  const [month, setMonth] = useState("");
  const [data, setData] = useState<{ events: CalendarEvent[]; duties: SundayDuty[] }>({ events: [], duties: [] });
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // 오늘 날짜는 브라우저에서 정함 (첫 화면은 1시간 캐시되므로)
  useEffect(() => {
    const t = todayKST();
    setToday(t);
    setMonth(t.slice(0, 7));
  }, []);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(async ({ data: u }) => {
      if (!u.user) return;
      const { data: p } = await supabase.from("profiles").select("role, status").eq("id", u.user.id).maybeSingle();
      setIsAdmin(p?.role === "admin" && p?.status === "approved");
    });
  }, []);

  useEffect(() => {
    if (!month) return;
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    const [from, to] = monthRange(month);
    Promise.all([
      supabase
        .from("calendar_events")
        .select("id, event_date, title, sort_order")
        .gte("event_date", from)
        .lte("event_date", to)
        .order("event_date")
        .order("sort_order")
        .order("created_at"),
      supabase.from("sunday_duties").select("duty_date, prayer_leader, servers").gte("duty_date", from).lte("duty_date", to),
    ]).then(([e, d]) => {
      if (!alive) return;
      setData({ events: (e.data ?? []) as CalendarEvent[], duties: (d.data ?? []) as SundayDuty[] });
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [month]);

  if (!month) return <div className="h-96 rounded-2xl bg-gray-50" />;

  const [y, m] = month.split("-").map(Number);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMonth((v) => shiftMonth(v, -1))}
          className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
          aria-label="이전 달"
        >
          ← 이전 달
        </button>
        <div className="flex items-center gap-2">
          <p className="text-lg font-bold text-gray-900">
            {y}년 {m}월
          </p>
          {month !== today.slice(0, 7) && (
            <button
              type="button"
              onClick={() => setMonth(today.slice(0, 7))}
              className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700"
            >
              이번 달
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMonth((v) => shiftMonth(v, 1))}
          className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
          aria-label="다음 달"
        >
          다음 달 →
        </button>
      </div>

      <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
        <CalendarGrid
          month={month}
          today={today}
          events={data.events}
          duties={data.duties}
          dayHref={isAdmin ? (d) => `/admin/calendar/${d}` : undefined}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
        <span>주일에는 대표기도자와 봉사 담당자가 표시됩니다.</span>
        {isAdmin && (
          <Link href={`/admin/calendar?month=${month}`} className="font-medium text-brand-700 hover:underline">
            달력 관리 · 엑셀 일괄 수정 →
          </Link>
        )}
      </div>
    </div>
  );
}
