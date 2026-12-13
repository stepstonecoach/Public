import type { ReactNode } from "react";
import { CARE_LABEL, MEETING_LABEL, formatTime } from "@/lib/cellReports";
import { formatDate } from "@/lib/format";
import { kstIso } from "@/lib/meditations";
import type { CellReport } from "@/lib/types";

/** 셀보고서 한 건 읽기 화면 (관리자 상세 · 셀리더 확인용) */
export default function CellReportView({ report: r }: { report: CellReport }) {
  const time = [formatTime(r.start_time), formatTime(r.end_time)].filter(Boolean).join(" ~ ");
  const attended = r.attendees.filter((a) => a.attended);
  const absent = r.attendees.filter((a) => !a.attended);

  return (
    <article className="space-y-5">
      <header className="rounded-2xl bg-brand-800 px-5 py-5 text-white sm:px-6">
        <p className="text-sm text-brand-100">{formatDate(kstIso(r.meeting_date))}</p>
        <h1 className="mt-1 text-2xl font-bold">{r.cell}</h1>
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-brand-50">
          <span>보고자 {r.reporter_name || "-"}</span>
          <span>{MEETING_LABEL[r.meeting_type]} 모임</span>
          {time && <span>{time}</span>}
        </p>
      </header>

      {r.meeting_type === "skip" && r.rest_note && (
        <Block title="쉼 주간 소식">
          <p className="whitespace-pre-line text-gray-800">{r.rest_note}</p>
        </Block>
      )}

      {r.meeting_type !== "skip" && (
        <Block title="함께한 인원">
          <p className="text-gray-800">
            전체 참석 <strong className="text-xl text-brand-800">{r.total_count}명</strong>
            <span className="ml-2 text-sm text-gray-500">
              (명단 {attended.length}명 · 명단 외 {r.extra_count}명 · 어린이·청소년 {r.youth_count}명 · 첫 참석 {r.newcomer_count}명)
            </span>
          </p>
          {attended.length > 0 && <p className="mt-2 text-sm text-gray-700">출석: {attended.map((a) => a.name).join(", ")}</p>}
          {absent.length > 0 && <p className="mt-1 text-sm text-gray-500">결석: {absent.map((a) => a.name).join(", ")}</p>}
        </Block>
      )}

      <Block title="말씀과 기도">
        <Item label="함께 나눈 말씀과 삶" value={r.word_life} />
        <Item label="셀, 부서 공동 기도제목" value={r.cell_prayer} />
        <Item label="교회를 위한 기도제목" value={r.church_prayer} />
        <Item label={r.mission ? `협력선교지(${r.mission})를 위한 기도제목` : "협력선교지를 위한 기도제목"} value={r.mission_prayer} />
        {r.prospects.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-semibold text-gray-600">셀원 (학생)이 품고 있는 태신자</p>
            <ul className="mt-2 space-y-2">
              {r.prospects.map((p, i) => (
                <li key={i} className="rounded-lg bg-gray-50 px-3 py-2 text-sm">
                  <p className="font-medium text-gray-800">
                    {p.name || "(이름 없음)"}
                    {p.relation && <span className="font-normal text-gray-600"> ({p.relation})</span>}
                    <span className="font-normal text-gray-500"> — 기도하는 셀원 {p.member || "-"}</span>
                  </p>
                  {(p.address || p.phone) && (
                    <p className="mt-0.5 text-gray-600">{[p.address, p.phone].filter(Boolean).join(" · ")}</p>
                  )}
                  {p.note && <p className="mt-1 whitespace-pre-line text-gray-700">{p.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Block>

      <Block title="목회 돌봄">
        <p className="text-sm">
          교역자 도움:{" "}
          <span
            className={`rounded-full px-2 py-0.5 font-semibold ${
              r.care_request === "visit"
                ? "bg-accent-100 text-accent-700"
                : r.care_request === "call"
                  ? "bg-brand-50 text-brand-700"
                  : "bg-gray-100 text-gray-600"
            }`}
          >
            {CARE_LABEL[r.care_request]}
          </span>
        </p>
        <Item label="심방 받을 분이나 특별한 보고 사항" value={r.care_note} />
      </Block>
    </article>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
      <h2 className="mb-3 text-lg font-bold text-gray-900">{title}</h2>
      {children}
    </section>
  );
}

function Item({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="mt-3 first:mt-0">
      <p className="text-sm font-semibold text-gray-600">{label}</p>
      <p className="mt-1 whitespace-pre-line text-gray-800">{value}</p>
    </div>
  );
}
