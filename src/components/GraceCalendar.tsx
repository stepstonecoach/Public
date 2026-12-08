"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CalendarGrid, { eventText } from "@/components/CalendarGrid";
import { EVENT_COLUMNS, WEEKDAYS, monthRange, sortEvents, weekday } from "@/lib/calendar";
import { addDays, shiftMonth } from "@/lib/meditations";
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
  const [upcoming, setUpcoming] = useState<{ events: CalendarEvent[]; duties: SundayDuty[] } | null>(null);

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
        .select(EVENT_COLUMNS)
        .gte("event_date", from)
        .lte("event_date", to)
        .order("event_date")
        .order("sort_order")
        .order("created_at"),
      supabase.from("sunday_duties").select("duty_date, prayer_leader, servers").gte("duty_date", from).lte("duty_date", to),
    ]).then(([e, d]) => {
      if (!alive) return;
      setData({ events: sortEvents((e.data ?? []) as CalendarEvent[]), duties: (d.data ?? []) as SundayDuty[] });
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [month]);

  // 오늘부터 2주 동안의 행사·모임 (보고 있는 달과 상관없이)
  useEffect(() => {
    if (!today) return;
    const supabase = createClient();
    if (!supabase) return;
    const until = addDays(today, 13);
    Promise.all([
      supabase.from("calendar_events").select(EVENT_COLUMNS).gte("event_date", today).lte("event_date", until).order("event_date").order("sort_order"),
      supabase.from("sunday_duties").select("duty_date, prayer_leader, servers").gte("duty_date", today).lte("duty_date", until),
    ]).then(([e, d]) =>
      setUpcoming({ events: sortEvents((e.data ?? []) as CalendarEvent[]), duties: (d.data ?? []) as SundayDuty[] }),
    );
  }, [today]);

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
          monthList={false}
        />
      </div>

      <UpcomingList today={today} data={upcoming} dayHref={isAdmin ? (d) => `/admin/calendar/${d}` : undefined} />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
        <span>주일에는 대표기도자와 봉사 담당자가 표시됩니다.</span>
        {isAdmin && (
          <Link href={`/admin/calendar?month=${month}`} className="font-medium text-brand-700 hover:underline">
            달력 관리 · 달력 일괄 업데이트 →
          </Link>
        )}
      </div>
    </div>
  );
}

/** 달력 아래: 오늘부터 2주 동안 있을 행사·모임 (휴대폰·PC 모두) */
function UpcomingList({
  today,
  data,
  dayHref,
}: {
  today: string;
  data: { events: CalendarEvent[]; duties: SundayDuty[] } | null;
  dayHref?: (date: string) => string;
}) {
  if (!today) return null;
  const until = addDays(today, 13);
  const byDate = new Map<string, CalendarEvent[]>();
  for (const e of data?.events ?? []) byDate.set(e.event_date, [...(byDate.get(e.event_date) ?? []), e]);
  const duty = new Map((data?.duties ?? []).filter((d) => d.prayer_leader || d.servers).map((d) => [d.duty_date, d]));
  const dates = [...new Set([...byDate.keys(), ...duty.keys()])].sort();
  const label = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;

  return (
    <section className="mt-4">
      <h3 className="mb-2 flex items-baseline justify-between gap-2">
        <span className="font-bold text-gray-900">앞으로 2주 일정</span>
        <span className="text-xs text-gray-500">
          {label(today)} ~ {label(until)}
        </span>
      </h3>
      {!data ? (
        <p className="rounded-xl bg-gray-50 px-4 py-3 text-center text-sm text-gray-400">불러오는 중…</p>
      ) : dates.length === 0 ? (
        <p className="rounded-xl bg-gray-50 px-4 py-3 text-center text-sm text-gray-500">앞으로 2주 동안 등록된 행사·모임이 없습니다.</p>
      ) : (
        <ul className="space-y-2">
          {dates.map((date) => {
            const d = duty.get(date);
            const dow = weekday(date);
            const isToday = date === today;
            const body = (
              <div className={`flex gap-3 rounded-xl px-3 py-2.5 text-sm ${isToday ? "bg-brand-50 ring-1 ring-brand-200" : "bg-gray-50"}`}>
                <span className={`w-16 shrink-0 font-semibold ${dow === 0 ? "text-accent-700" : dow === 6 ? "text-brand-700" : "text-gray-800"}`}>
                  {label(date)}
                  <span className="ml-0.5 text-xs font-normal">({WEEKDAYS[dow]})</span>
                  {isToday && <span className="block text-[11px] font-semibold text-brand-700">오늘</span>}
                </span>
                <span className="min-w-0 flex-1 space-y-0.5">
                  {(byDate.get(date) ?? []).map((e) => (
                    <span key={e.id} className="block text-gray-800">
                      {eventText(e)}
                    </span>
                  ))}
                  {d && (
                    <span className="block text-xs text-gray-600">
                      {d.prayer_leader && (
                        <>
                          <b className="text-accent-700">대표기도</b> {d.prayer_leader}
                        </>
                      )}
                      {d.prayer_leader && d.servers && " · "}
                      {d.servers && (
                        <>
                          <b className="text-accent-700">봉사</b> {d.servers}
                        </>
                      )}
                    </span>
                  )}
                </span>
              </div>
            );
            return (
              <li key={date}>
                {dayHref ? (
                  <Link href={dayHref(date)} className="block hover:brightness-95">
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
