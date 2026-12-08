import Link from "next/link";
import type { ReactNode } from "react";
import { WEEKDAYS, isSunday, monthWeeks, timeLabel, weekday } from "@/lib/calendar";
import type { CalendarEvent, SundayDuty } from "@/lib/types";

type Props = {
  month: string; // YYYY-MM
  today: string;
  events: CalendarEvent[];
  duties: SundayDuty[];
  /** 날짜를 누르면 갈 주소 (관리자 수정용). 없으면 누를 수 없음 */
  dayHref?: (date: string) => string;
  /** 일정이 없는 주일에도 '대표기도·봉사 미정' 표시 (관리자 화면) */
  showEmptyDuty?: boolean;
  /** 휴대폰에서 달력 아래 '이달의 일정' 목록 (첫 화면은 대신 '앞으로 2주' 목록을 씀) */
  monthList?: boolean;
};

/** "오후 2시 제직회 · 그레이스홀" */
export function eventText(e: CalendarEvent, withPlace = true): string {
  return [timeLabel(e.start_time), e.title].filter(Boolean).join(" ") + (withPlace && e.place ? ` · ${e.place}` : "");
}

/** 월별 달력 — 첫 화면과 관리자 화면에서 함께 씀 (화면 상태 없음) */
export default function CalendarGrid({ month, today, events, duties, dayHref, showEmptyDuty, monthList = true }: Props) {
  const byDate = new Map<string, CalendarEvent[]>();
  for (const e of events) byDate.set(e.event_date, [...(byDate.get(e.event_date) ?? []), e]);
  const duty = new Map(duties.map((d) => [d.duty_date, d]));

  const hasDuty = (d?: SundayDuty) => !!(d && (d.prayer_leader || d.servers));
  const days = monthWeeks(month).flat().filter((d): d is string => !!d);
  const listed = days.filter((d) => byDate.has(d) || hasDuty(duty.get(d)));

  const Cell = ({ date, children }: { date: string; children: ReactNode }) =>
    dayHref ? (
      <Link href={dayHref(date)} className="block h-full rounded-lg p-1 hover:bg-brand-50 sm:p-1.5" aria-label={`${date} 수정`}>
        {children}
      </Link>
    ) : (
      <div className="h-full p-1 sm:p-1.5">{children}</div>
    );

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50 text-center text-xs font-semibold">
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={`py-2 ${i === 0 ? "text-accent-700" : i === 6 ? "text-brand-700" : "text-gray-600"}`}>
              {w}
            </div>
          ))}
        </div>
        {monthWeeks(month).map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 border-b border-gray-100 last:border-0">
            {week.map((date, di) => {
              if (!date) return <div key={di} className="min-h-14 bg-gray-50/50 sm:min-h-28" />;
              const list = byDate.get(date) ?? [];
              const d = duty.get(date);
              const sunday = isSunday(date);
              const dow = weekday(date);
              const isToday = date === today;
              return (
                <div key={date} className={`min-h-14 border-r border-gray-100 last:border-r-0 sm:min-h-28 ${sunday ? "bg-accent-100/30" : ""}`}>
                  <Cell date={date}>
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold sm:text-sm ${
                        isToday ? "bg-brand-600 text-white" : dow === 0 ? "text-accent-700" : dow === 6 ? "text-brand-700" : "text-gray-700"
                      }`}
                    >
                      {Number(date.slice(8))}
                    </span>

                    {/* 휴대폰: 점으로만 표시 (아래 목록에서 자세히) */}
                    <span className="mt-0.5 flex gap-0.5 pl-1 sm:hidden">
                      {list.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />}
                      {hasDuty(d) && <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />}
                    </span>

                    {/* 태블릿·PC: 글자로 표시 */}
                    <div className="mt-1 hidden space-y-0.5 sm:block">
                      {list.map((e) => (
                        <p key={e.id} title={eventText(e)} className="truncate rounded bg-brand-50 px-1 py-0.5 text-[11px] leading-tight text-brand-800">
                          {e.start_time && <span className="font-semibold">{timeLabel(e.start_time)} </span>}
                          {e.title}
                        </p>
                      ))}
                      {sunday && (hasDuty(d) || showEmptyDuty) && (
                        <div className="space-y-0.5 text-[11px] leading-tight">
                          <p className="truncate text-gray-700" title={d?.prayer_leader ?? ""}>
                            <span className="font-semibold text-accent-700">기도</span> {d?.prayer_leader || <span className="text-gray-400">미정</span>}
                          </p>
                          <p className="line-clamp-2 text-gray-700" title={d?.servers ?? ""}>
                            <span className="font-semibold text-accent-700">봉사</span> {d?.servers || <span className="text-gray-400">미정</span>}
                          </p>
                        </div>
                      )}
                    </div>
                  </Cell>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* 휴대폰: 이달의 일정 목록 */}
      {monthList && (
      <ul className="mt-3 space-y-2 sm:hidden">
        {listed.length === 0 ? (
          <li className="rounded-xl bg-gray-50 px-4 py-3 text-center text-sm text-gray-500">이달에 등록된 일정이 없습니다.</li>
        ) : (
          listed.map((date) => {
            const d = duty.get(date);
            const dow = weekday(date);
            const body = (
              <div className="flex gap-3 rounded-xl bg-gray-50 px-3 py-2.5 text-sm">
                <span className={`w-12 shrink-0 font-semibold ${dow === 0 ? "text-accent-700" : "text-gray-800"}`}>
                  {Number(date.slice(5, 7))}/{Number(date.slice(8))}
                  <span className="ml-0.5 text-xs font-normal">({WEEKDAYS[dow]})</span>
                </span>
                <span className="min-w-0 flex-1 space-y-0.5">
                  {(byDate.get(date) ?? []).map((e) => (
                    <span key={e.id} className="block text-gray-800">
                      {eventText(e)}
                    </span>
                  ))}
                  {hasDuty(d) && (
                    <span className="block text-xs text-gray-600">
                      {d?.prayer_leader && (
                        <>
                          <b className="text-accent-700">대표기도</b> {d.prayer_leader}
                        </>
                      )}
                      {d?.prayer_leader && d?.servers && " · "}
                      {d?.servers && (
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
          })
        )}
      </ul>
      )}
    </div>
  );
}
