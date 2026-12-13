"use client";

import { useActionState, useState, type ReactNode } from "react";
import { saveCellReport } from "@/lib/actions/cellReport";
import { CARE_REQUESTS, MAX_ATTENDEES, MAX_PROSPECTS, MEETING_TYPES, count, totalCount } from "@/lib/cellReports";
import { Notice, inputClass } from "@/components/ui";
import type { CareRequest, CellAttendee, CellProspect, CellReport, MeetingType, Mission } from "@/lib/types";

type Props = {
  cells: string[];
  defaultCell: string;
  reporterName: string;
  today: string;
  /** 셀 이름 → 협력선교지 (관리자가 연결, 기도제목 포함) */
  missionByCell: Record<string, Mission>;
  report?: CellReport | null;
};

const EMPTY_PROSPECT: CellProspect = { member: "", name: "", relation: "", address: "", phone: "", note: "" };

/** 주간 셀, 부서 보고서 작성·수정 양식 */
export default function CellReportForm({ cells, defaultCell, reporterName, today, missionByCell, report }: Props) {
  const [state, action, pending] = useActionState(saveCellReport, null);
  const [cell, setCell] = useState(report?.cell ?? defaultCell);
  const mission = missionByCell[cell];

  const [meetingType, setMeetingType] = useState<MeetingType>(report?.meeting_type ?? "offline");
  const [attendees, setAttendees] = useState<CellAttendee[]>(() => {
    const list = report?.attendees ?? [];
    return list.length < MAX_ATTENDEES ? [...list, { name: "", attended: false }] : list;
  });
  const [extra, setExtra] = useState(report?.extra_count ?? 0);
  const [youth, setYouth] = useState(report?.youth_count ?? 0);
  const [newcomer, setNewcomer] = useState(report?.newcomer_count ?? 0);
  const [prospects, setProspects] = useState<CellProspect[]>(
    report?.prospects?.length ? report.prospects : [{ ...EMPTY_PROSPECT }],
  );
  const [care, setCare] = useState<CareRequest>(report?.care_request ?? "none");

  const skipped = meetingType === "skip";
  const named = attendees.filter((a) => a.name.trim());
  const listed = named.filter((a) => a.attended).length;
  const total = totalCount(named, extra);
  const cellOptions = report && !cells.includes(report.cell) ? [report.cell, ...cells] : cells;

  // 이름을 쓰면 출석으로 표시하고, 마지막 칸을 채우면 다음 칸을 엶 (최대 10명)
  const setAttendee = (i: number, patch: Partial<CellAttendee>) => {
    setAttendees((prev) => {
      const next = prev.map((a, idx) => {
        if (idx !== i) return a;
        const merged = { ...a, ...patch };
        if (patch.name !== undefined && !a.name.trim() && patch.name.trim()) merged.attended = true;
        return merged;
      });
      const last = next[next.length - 1];
      if (last.name.trim() && next.length < MAX_ATTENDEES) next.push({ name: "", attended: false });
      return next;
    });
  };

  const setProspect = (i: number, patch: Partial<CellProspect>) =>
    setProspects((prev) => prev.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  return (
    <form action={action} className="space-y-6">
      {report && <input type="hidden" name="id" value={report.id} />}
      <input type="hidden" name="attendees" value={JSON.stringify(named)} />
      <input type="hidden" name="prospects" value={JSON.stringify(prospects)} />

      {/* 모임 소식 */}
      <Card icon="calendar" title="모임 소식">
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="셀, 부서 이름" required>
            <select name="cell" value={cell} onChange={(e) => setCell(e.target.value)} required className={inputClass}>
              <option value="">셀이나 부서를 선택해 주세요</option>
              {cellOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Label>
          <Label text="보고자 이름">
            <input
              name="reporter_name"
              defaultValue={report?.reporter_name ?? reporterName}
              maxLength={40}
              placeholder="이름을 적어 주세요"
              className={inputClass}
            />
          </Label>
        </div>

        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-semibold text-gray-800">이번 주 모임</legend>
          <div className="grid grid-cols-3 gap-2">
            {MEETING_TYPES.map((t) => (
              <Choice key={t.value} name="meeting_type" value={t.value} checked={meetingType === t.value} onChange={() => setMeetingType(t.value)}>
                {t.label}
              </Choice>
            ))}
          </div>
        </fieldset>

        <div className="mt-5">
          <Label text="모임 날짜" required>
            <input type="date" name="meeting_date" required defaultValue={report?.meeting_date ?? today} max={today} className={inputClass} />
          </Label>
        </div>

        {skipped && (
          <div className="mt-5">
            <Label text="쉼 주간 소식" optional>
              <input
                name="rest_note"
                maxLength={1000}
                defaultValue={report?.rest_note ?? ""}
                placeholder="예) 명절이라 쉬었습니다. 다음 주에 다시 모입니다."
                className={inputClass}
              />
            </Label>
          </div>
        )}

        {!skipped && (
          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold text-gray-800">
              시간 <span className="font-normal text-gray-400">선택</span>
            </p>
            <div className="grid grid-cols-2 gap-3 sm:max-w-md">
              <Label text="시작 시간" small>
                <input type="time" name="start_time" defaultValue={report?.start_time?.slice(0, 5) ?? ""} className={inputClass} />
              </Label>
              <Label text="종료 시간" small>
                <input type="time" name="end_time" defaultValue={report?.end_time?.slice(0, 5) ?? ""} className={inputClass} />
              </Label>
            </div>
          </div>
        )}
      </Card>

      {/* 함께한 인원 */}
      {!skipped && (
        <Card icon="people" title="함께한 인원">
          <p className="text-sm font-semibold text-gray-800">참석자 이름</p>
          <p className="mt-1 text-sm text-gray-500">
            이름을 쓰면 출석으로 표시되고 다음 칸이 열립니다. 최대 {MAX_ATTENDEES}명까지 적을 수 있고, 결석한 분은 체크를 해제해 주세요.
          </p>
          <ol className="mt-3 space-y-2">
            {attendees.map((a, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-6 shrink-0 text-center text-sm font-semibold text-gray-500">{i + 1}</span>
                <input
                  value={a.name}
                  onChange={(e) => setAttendee(i, { name: e.target.value })}
                  maxLength={30}
                  placeholder="이름 입력"
                  aria-label={`참석자 ${i + 1} 이름`}
                  className={inputClass}
                />
                <label
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-sm ${
                    a.attended && a.name.trim() ? "border-brand-300 bg-brand-50 text-brand-800" : "border-gray-200 bg-gray-50 text-gray-500"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={a.attended && !!a.name.trim()}
                    disabled={!a.name.trim()}
                    onChange={(e) => setAttendee(i, { attended: e.target.checked })}
                    className="h-4 w-4 accent-brand-600"
                  />
                  출석
                </label>
              </li>
            ))}
          </ol>

          <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            <CountInput label="명단 외 참석" name="extra_count" value={extra} onChange={setExtra} />
            <CountInput label="그중 어린이·청소년" name="youth_count" value={youth} onChange={setYouth} />
            <CountInput label="그중 첫 참석" name="newcomer_count" value={newcomer} onChange={setNewcomer} />
          </div>
          <p className="mt-2 text-sm text-gray-500">
            이름을 적지 않은 참석자는 &apos;명단 외 참석&apos;에 더해 주세요. 어린이·청소년과 첫 참석은 전체 인원에 포함됩니다.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 px-4 py-3">
            <p className="text-gray-800">
              전체 참석 <strong className="ml-1 text-xl text-brand-800">{total}명</strong>
            </p>
            <p className="text-sm text-gray-500">
              명단 {listed}명 · 명단 외 {extra}명
            </p>
          </div>
        </Card>
      )}

      {/* 말씀과 기도 */}
      <Card icon="book" title="말씀과 기도">
        <Label text="함께 나눈 말씀과 삶" required={!skipped} hint="마음에 남은 말씀이나 감사, 실천하기로 한 일을 한 줄 적어 주세요.">
          <textarea name="word_life" rows={3} maxLength={5000} defaultValue={report?.word_life ?? ""} required={!skipped} className={inputClass} />
        </Label>
        <div className="mt-5 space-y-5">
          <Label text="셀, 부서 공동 기도제목" optional>
            <textarea name="cell_prayer" rows={2} maxLength={3000} defaultValue={report?.cell_prayer ?? ""} placeholder="함께 기도할 제목을 적어 주세요." className={inputClass} />
          </Label>
          <Label text="교회를 위한 기도제목" optional>
            <textarea
              name="church_prayer"
              rows={2}
              maxLength={3000}
              defaultValue={report?.church_prayer ?? ""}
              placeholder="그레이스교회를 위해 함께 드리고 싶은 기도를 적어 주세요."
              className={inputClass}
            />
          </Label>
          {/* 협력선교지를 위한 기도제목 — 셀에 연결된 선교지가 있으면 교회가 올린 기도제목도 함께 보여 줌 */}
          <div className={mission ? "rounded-xl border border-leaf-100 bg-leaf-100/40 p-4" : ""}>
            <Label text="협력선교지를 위한 기도제목" optional hint={mission ? `협력선교지 · ${mission.name}` : undefined}>
              <textarea
                name="mission_prayer"
                rows={2}
                maxLength={3000}
                defaultValue={report?.mission_prayer ?? ""}
                placeholder={mission ? `${mission.name}의 선교사 가정과 현지 교회를 위한 기도를 적어 주세요.` : "협력선교지와 선교사 가정을 위한 기도를 적어 주세요."}
                className={inputClass}
              />
            </Label>
            {mission?.prayer && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-leaf-700">교회가 올린 {mission.name} 기도제목 보기</summary>
                <p className="mt-2 whitespace-pre-line leading-7 text-gray-700">{mission.prayer}</p>
              </details>
            )}
          </div>
        </div>

        <div className="mt-6">
          <p className="text-sm font-semibold text-gray-800">
            셀원 (학생)이 품고 있는 태신자 <span className="font-normal text-gray-400">선택</span>
          </p>
          <p className="mt-1 text-sm text-gray-500">복음을 전하고 싶어 기도하는 분이 있다면 적어 주세요. 여러 분이면 한 분씩 추가해 주세요.</p>
          <div className="mt-3 space-y-3">
            {prospects.map((p, i) => (
              <fieldset key={i} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <legend className="px-1 text-sm font-semibold text-gray-800">태신자 {i + 1}</legend>
                <Label text="기도하는 셀원 (학생) 이름" small>
                  <input value={p.member} onChange={(e) => setProspect(i, { member: e.target.value })} maxLength={30} className={inputClass} />
                </Label>
                <p className="mt-3 mb-1 text-sm font-semibold text-gray-800">태신자 이름, 관계</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={p.name}
                    onChange={(e) => setProspect(i, { name: e.target.value })}
                    maxLength={30}
                    placeholder="태신자 이름"
                    aria-label="태신자 이름"
                    className={inputClass}
                  />
                  <input
                    value={p.relation ?? ""}
                    onChange={(e) => setProspect(i, { relation: e.target.value })}
                    maxLength={30}
                    placeholder="관계"
                    aria-label="관계"
                    className={inputClass}
                  />
                </div>
                <p className="mt-3 mb-1 text-sm font-semibold text-gray-800">
                  태신자 주소, 연락처 <span className="text-xs font-normal text-gray-400">선택</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
                  <input
                    value={p.address ?? ""}
                    onChange={(e) => setProspect(i, { address: e.target.value })}
                    maxLength={200}
                    placeholder="주소"
                    aria-label="태신자 주소"
                    className={inputClass}
                  />
                  <input
                    type="tel"
                    value={p.phone ?? ""}
                    onChange={(e) => setProspect(i, { phone: e.target.value })}
                    maxLength={30}
                    placeholder="연락처"
                    aria-label="태신자 연락처"
                    className={inputClass}
                  />
                </div>
                <div className="mt-3">
                  <Label text="기도제목이나 최근 만남 소식" small>
                    <textarea
                      value={p.note}
                      onChange={(e) => setProspect(i, { note: e.target.value })}
                      rows={2}
                      maxLength={1000}
                      placeholder="예) 이번 주에 함께 식사했습니다. 자연스럽게 예배에 초대할 수 있도록 기도해 주세요."
                      className={inputClass}
                    />
                  </Label>
                </div>
                <div className="mt-2 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setProspects((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : [{ ...EMPTY_PROSPECT }]))
                    }
                    className="text-sm text-gray-600 underline hover:text-red-600"
                  >
                    삭제
                  </button>
                </div>
              </fieldset>
            ))}
          </div>
          {prospects.length < MAX_PROSPECTS && (
            <button
              type="button"
              onClick={() => setProspects((prev) => [...prev, { ...EMPTY_PROSPECT }])}
              className="mt-3 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              + 태신자 추가
            </button>
          )}
        </div>
      </Card>

      {/* 목회 돌봄 */}
      <Card icon="heart" title="목회 돌봄">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-gray-800">교역자의 도움이 필요한가요?</legend>
          <div className="grid grid-cols-3 gap-2">
            {CARE_REQUESTS.map((c) => (
              <Choice key={c.value} name="care_request" value={c.value} checked={care === c.value} onChange={() => setCare(c.value)}>
                {c.label}
              </Choice>
            ))}
          </div>
        </fieldset>
        <div className="mt-5">
          <Label text="심방 받을 분이나 특별한 보고 사항 (생일이나 경조사)" optional>
            <textarea
              name="care_note"
              rows={3}
              maxLength={3000}
              defaultValue={report?.care_note ?? ""}
              placeholder="교역자가 심방하거나 함께 축하하고 위로할 소식을 적어 주세요."
              className={inputClass}
            />
          </Label>
        </div>
      </Card>

      <Notice state={state} />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-brand-700 py-4 text-lg font-bold text-white shadow-sm hover:bg-brand-800 disabled:opacity-60"
      >
        {pending ? "제출하는 중…" : report ? "✓ 수정한 내용 저장" : "✓ 셀보고서 제출"}
      </button>
    </form>
  );
}

/* ---------- 작은 부품들 ---------- */

const ICONS: Record<string, ReactNode> = {
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.8 3 2.6 3.5 5.2" />
    </>
  ),
  book: <path d="M12 6.5C10.3 5 7.5 4.5 3 4.5v14c4.5 0 7.3.5 9 2 1.7-1.5 4.5-2 9-2v-14c-4.5 0-7.3.5-9 2zM12 6.5v14" />,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
};

function Card({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-gray-900">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[icon]}
          </svg>
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Label({
  text,
  required,
  optional,
  hint,
  small,
  children,
}: {
  text: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  small?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={`block font-semibold text-gray-800 ${small ? "mb-1 text-sm" : "text-sm"}`}>
        {text}
        {required && <span className="ml-0.5 text-red-500">*</span>}
        {optional && <span className="ml-1.5 text-xs font-normal text-gray-400">선택</span>}
      </span>
      {hint && <span className="mt-0.5 block text-sm text-gray-500">{hint}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

function Choice({
  name,
  value,
  checked,
  onChange,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-3 text-center text-sm transition ${
        checked ? "border-brand-400 bg-brand-50 font-semibold text-brand-800" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="accent-brand-600" />
      {children}
    </label>
  );
}

function CountInput({ label, name, value, onChange }: { label: string; name: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-gray-800 sm:text-sm">{label}</span>
      <span className="relative block">
        <input
          type="number"
          name={name}
          min={0}
          max={999}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(count(e.target.value))}
          className={`${inputClass} pr-8`}
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-gray-500">명</span>
      </span>
    </label>
  );
}
