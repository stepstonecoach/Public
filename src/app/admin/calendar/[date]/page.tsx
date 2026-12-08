import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { EVENT_COLUMNS, isSunday, sortEvents } from "@/lib/calendar";
import { formatDate } from "@/lib/format";
import { addDays, isValidDate, kstIso } from "@/lib/meditations";
import type { CalendarEvent, SundayDuty } from "@/lib/types";
import { AddEventForm, DutyForm, EventRow } from "../forms";

export default async function AdminCalendarDayPage({ params }: { params: Promise<{ date: string }> }) {
  const { supabase } = await requireAdmin();
  const { date } = await params;
  if (!isValidDate(date)) notFound();
  const sunday = isSunday(date);

  const [e, d] = await Promise.all([
    supabase.from("calendar_events").select(EVENT_COLUMNS).eq("event_date", date).order("sort_order").order("created_at"),
    sunday ? supabase.from("sunday_duties").select("duty_date, prayer_leader, servers").eq("duty_date", date).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const events = sortEvents((e.data ?? []) as CalendarEvent[]);
  const duty = d.data as SundayDuty | null;

  return (
    <Container className="mt-8 max-w-2xl space-y-6">
      <nav className="flex items-center justify-between text-sm">
        <Link href={`/admin/calendar/${addDays(date, -1)}`} className="rounded-md px-3 py-1.5 text-gray-600 hover:bg-gray-100">
          ← 전날
        </Link>
        <Link href={`/admin/calendar?month=${date.slice(0, 7)}`} className="rounded-md px-3 py-1.5 text-brand-700 hover:bg-brand-50">
          달력으로
        </Link>
        <Link href={`/admin/calendar/${addDays(date, 1)}`} className="rounded-md px-3 py-1.5 text-gray-600 hover:bg-gray-100">
          다음날 →
        </Link>
      </nav>

      <h1 className={`text-2xl font-bold ${sunday ? "text-accent-700" : "text-gray-900"}`}>{formatDate(kstIso(date))}</h1>

      <section className="rounded-2xl border border-gray-200 p-5">
        <h2 className="font-bold text-gray-900">행사 · 모임</h2>
        {events.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">등록된 일정이 없습니다.</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100">
            {events.map((ev) => (
              <EventRow key={ev.id} event={ev} />
            ))}
          </ul>
        )}
        <AddEventForm key={`add-${date}`} date={date} />
      </section>

      {sunday ? (
        <DutyForm key={`duty-${date}`} date={date} duty={duty} />
      ) : (
        <p className="text-sm text-gray-500">대표기도자·봉사 담당자는 주일에만 입력합니다.</p>
      )}
    </Container>
  );
}
