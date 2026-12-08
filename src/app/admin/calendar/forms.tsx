"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addEvent, deleteEvent, importCalendar, saveDuty, updateEvent } from "@/lib/actions/calendar";
import { Button, Notice, inputClass } from "@/components/ui";
import type { CalendarEvent, SundayDuty } from "@/lib/types";

const monthEnd = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
};

/** 달력 일괄 업데이트 — 고른 기간의 매일을 엑셀로 */
export function CalendarExcel({ month }: { month: string }) {
  const [state, action, pending] = useActionState(importCalendar, null);
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <section className="rounded-2xl border border-accent-300 bg-accent-100/30 p-5">
      <h2 className="font-bold text-gray-900">달력 일괄 업데이트</h2>
      <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-gray-600">
        <li>기간을 골라 양식을 내려받습니다. 그 기간의 하루하루가 한 줄씩 있고, 지금 입력된 행사·모임과 주일 담당자가 채워져 있습니다.</li>
        <li>엑셀에서 날마다 행사·모임(시간·장소)과, 주일에는 대표기도자·봉사 담당자를 적어 저장합니다. 하루에 일정이 여럿이면 그 날짜 줄을 하나 더 넣으세요.</li>
        <li>아래에서 파일을 올리면 파일에 있는 날짜의 달력이 파일 내용으로 한꺼번에 바뀝니다.</li>
      </ol>

      <form method="get" action="/admin/calendar/template" className="mt-4 flex flex-wrap items-end gap-2 text-sm">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-gray-700">시작일</span>
          <input type="date" name="from" defaultValue={`${month}-01`} required className={`${inputClass} py-1.5`} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-gray-700">종료일</span>
          <input type="date" name="to" defaultValue={monthEnd(month)} required className={`${inputClass} py-1.5`} />
        </label>
        <Button type="submit" variant="secondary">
          ⬇ 엑셀 양식 다운로드
        </Button>
      </form>

      <form ref={ref} action={action} className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <input
          type="file"
          name="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          required
          className="max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:font-semibold file:text-gray-700"
        />
        <Button type="submit" disabled={pending}>
          {pending ? "반영 중…" : "⬆ 달력 일괄 업데이트"}
        </Button>
      </form>
      <div className="mt-3">
        <Notice state={state} />
      </div>
    </section>
  );
}

/** 주일 담당자 개별 입력 */
export function DutyForm({ date, duty }: { date: string; duty: SundayDuty | null }) {
  const [state, action, pending] = useActionState(saveDuty, null);
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-accent-300 bg-accent-100/30 p-5">
      <h2 className="font-bold text-gray-900">주일 섬김</h2>
      <input type="hidden" name="duty_date" value={date} />
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-gray-800">대표기도자</span>
        <input name="prayer_leader" defaultValue={duty?.prayer_leader ?? ""} maxLength={40} placeholder="예: 홍길동 장로" className={inputClass} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-gray-800">봉사 담당자</span>
        <textarea
          name="servers"
          rows={3}
          defaultValue={duty?.servers ?? ""}
          maxLength={300}
          placeholder="예: 안내: 김OO, 박OO / 식당: 이OO"
          className={inputClass}
        />
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : "저장"}
        </Button>
        <div className="flex-1">
          <Notice state={state} />
        </div>
      </div>
    </form>
  );
}

/** 행사·모임 추가 — 날짜 고르기, 시간·장소(선택), 매주 반복(선택) */
export function AddEventForm({ date, pickDate = false }: { date: string; pickDate?: boolean }) {
  const [state, action, pending] = useActionState(addEvent, null);
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [repeat, setRepeat] = useState(false);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      setRepeat(false);
      router.refresh();
    }
  }, [state, router]);
  return (
    <form ref={ref} action={action} className="mt-3 space-y-2">
      <div className="grid gap-2 sm:grid-cols-[auto_auto_1fr]">
        {pickDate ? (
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-gray-700">날짜</span>
            <input type="date" name="event_date" defaultValue={date} required className={`${inputClass} py-1.5`} />
          </label>
        ) : (
          <input type="hidden" name="event_date" value={date} />
        )}
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-gray-700">시간 (선택)</span>
          <input type="time" name="start_time" step={600} className={`${inputClass} py-1.5`} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-gray-700">장소 (선택)</span>
          <input name="place" maxLength={40} placeholder="예: 본당, 그레이스홀" className={`${inputClass} py-1.5`} />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-gray-700">행사·모임 이름</span>
        <input name="title" required maxLength={60} placeholder="예: 성탄절 예배, 제직회, 청년부 모임" className={inputClass} />
      </label>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1.5 text-gray-700">
          <input type="checkbox" name="repeat" value="weekly" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />
          매주 반복
        </label>
        {repeat && (
          <label className="flex items-center gap-1.5 text-gray-700">
            <input type="date" name="repeat_until" required className={`${inputClass} py-1`} />
            까지
          </label>
        )}
        <Button type="submit" disabled={pending} className="ml-auto shrink-0">
          {pending ? "추가 중…" : "＋ 추가"}
        </Button>
      </div>
      <Notice state={state} />
    </form>
  );
}

/** 일정 한 줄 (이름·시간·장소 수정 · 삭제) */
export function EventRow({ event: e }: { event: CalendarEvent }) {
  const [state, action, pending] = useActionState(updateEvent, null);
  const [delState, delAction, deleting] = useActionState(deleteEvent, null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok || delState?.ok) router.refresh();
  }, [state, delState, router]);
  if (delState?.ok) return null;

  return (
    <li className="py-2">
      <div className="flex gap-2">
        <form action={action} className="grid flex-1 gap-2 sm:grid-cols-[auto_1fr_8rem_auto]">
          <input type="hidden" name="id" value={e.id} />
          <input type="hidden" name="event_date" value={e.event_date} />
          <input type="time" name="start_time" step={600} defaultValue={e.start_time?.slice(0, 5) ?? ""} aria-label="시간" className={`${inputClass} py-1.5`} />
          <input name="title" defaultValue={e.title} required maxLength={60} aria-label="행사·모임 이름" className={`${inputClass} py-1.5`} />
          <input name="place" defaultValue={e.place ?? ""} maxLength={40} placeholder="장소" aria-label="장소" className={`${inputClass} py-1.5`} />
          <Button type="submit" variant="secondary" disabled={pending} className="shrink-0 px-3 py-1.5">
            {pending ? "…" : "저장"}
          </Button>
        </form>
        <form action={delAction}>
          <input type="hidden" name="id" value={e.id} />
          <input type="hidden" name="event_date" value={e.event_date} />
          <Button type="submit" variant="ghost" disabled={deleting} className="px-3 py-1.5 text-red-600 hover:bg-red-50">
            삭제
          </Button>
        </form>
      </div>
      {(state || delState) && (
        <div className="mt-1">
          <Notice state={delState ?? state} />
        </div>
      )}
    </li>
  );
}
