import Link from "next/link";
import CalendarGrid from "@/components/CalendarGrid";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { EVENT_COLUMNS, MONTH_RE, monthRange, sortEvents } from "@/lib/calendar";
import { shiftMonth, todayKST } from "@/lib/meditations";
import type { CalendarEvent, SundayDuty } from "@/lib/types";
import { AddEventForm, CalendarExcel } from "./forms";

export default async function AdminCalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { supabase } = await requireAdmin();
  const today = todayKST();
  const sp = await searchParams;
  const month = MONTH_RE.test(sp.month ?? "") ? sp.month! : today.slice(0, 7);
  const [from, to] = monthRange(month);

  const [e, d] = await Promise.all([
    supabase
      .from("calendar_events")
      .select(EVENT_COLUMNS)
      .gte("event_date", from)
      .lte("event_date", to)
      .order("event_date")
      .order("sort_order")
      .order("created_at"),
    supabase.from("sunday_duties").select("duty_date, prayer_leader, servers").gte("duty_date", from).lte("duty_date", to),
  ]);
  const [y, m] = month.split("-").map(Number);

  return (
    <Container className="mt-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">그레이스 달력</h1>
        <p className="mt-1 text-sm text-gray-500">
          첫 화면에 보이는 달력입니다. 아래에서 행사·모임을 바로 추가하거나, 날짜를 눌러 그 날의 일정과 (주일이면) 대표기도자·봉사 담당자를 고칠 수 있습니다.
        </p>
      </div>

      <section className="rounded-2xl border border-brand-200 bg-brand-50/40 p-5">
        <h2 className="font-bold text-gray-900">행사 · 모임 추가</h2>
        <p className="mt-1 text-sm text-gray-500">
          주일이 아닌 날도 넣을 수 있습니다. 예) 12월 25일 성탄절 예배. 매주 있는 모임은 &apos;매주 반복&apos;을 켜고 마지막 날짜를 고르세요.
        </p>
        <AddEventForm key={month} date={month === today.slice(0, 7) ? today : `${month}-01`} pickDate />
      </section>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2 text-sm">
          <Link href={`/admin/calendar?month=${shiftMonth(month, -1)}`} className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100">
            ← 이전 달
          </Link>
          <div className="flex items-center gap-2">
            <p className="text-lg font-bold text-gray-900">
              {y}년 {m}월
            </p>
            {month !== today.slice(0, 7) && (
              <Link href="/admin/calendar" className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                이번 달
              </Link>
            )}
          </div>
          <Link href={`/admin/calendar?month=${shiftMonth(month, 1)}`} className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100">
            다음 달 →
          </Link>
        </div>
        <CalendarGrid
          month={month}
          today={today}
          events={sortEvents((e.data ?? []) as CalendarEvent[])}
          duties={(d.data ?? []) as SundayDuty[]}
          dayHref={(date) => `/admin/calendar/${date}`}
          showEmptyDuty
        />
      </div>

      <CalendarExcel key={`xl-${month}`} month={month} />
    </Container>
  );
}
