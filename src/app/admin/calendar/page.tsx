import Link from "next/link";
import CalendarGrid from "@/components/CalendarGrid";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { MONTH_RE, monthRange } from "@/lib/calendar";
import { shiftMonth, todayKST } from "@/lib/meditations";
import type { CalendarEvent, SundayDuty } from "@/lib/types";
import { DutyExcel } from "./forms";

export default async function AdminCalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { supabase } = await requireAdmin();
  const today = todayKST();
  const sp = await searchParams;
  const month = MONTH_RE.test(sp.month ?? "") ? sp.month! : today.slice(0, 7);
  const [from, to] = monthRange(month);

  const [e, d] = await Promise.all([
    supabase
      .from("calendar_events")
      .select("id, event_date, title, sort_order")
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
          첫 화면에 보이는 달력입니다. 날짜를 누르면 그 날의 주요 일정과 (주일이면) 대표기도자·봉사 담당자를 고칠 수 있습니다.
        </p>
      </div>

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
          events={(e.data ?? []) as CalendarEvent[]}
          duties={(d.data ?? []) as SundayDuty[]}
          dayHref={(date) => `/admin/calendar/${date}`}
          showEmptyDuty
        />
      </div>

      <DutyExcel month={month} />
    </Container>
  );
}
