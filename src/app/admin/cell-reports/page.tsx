import Link from "next/link";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { MEETING_LABEL } from "@/lib/cellReports";
import { getAllCells, isReportCell } from "@/lib/cells";
import { formatDate, formatShortDate } from "@/lib/format";
import { addDays, kstIso, todayKST } from "@/lib/meditations";
import type { CellReport } from "@/lib/types";

type Row = Pick<
  CellReport,
  "id" | "cell" | "reporter_name" | "meeting_date" | "meeting_type" | "total_count" | "newcomer_count" | "care_request" | "created_at"
>;
type Search = { view?: string; cell?: string };

export default async function AdminCellReportsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const view = sp.view === "cell" ? "cell" : "date";
  const cellFilter = sp.cell ?? "";

  let q = supabase
    .from("cell_reports")
    .select("id, cell, reporter_name, meeting_date, meeting_type, total_count, newcomer_count, care_request, created_at")
    .order("meeting_date", { ascending: false })
    .order("cell", { ascending: true })
    .limit(300);
  if (cellFilter) q = q.eq("cell", cellFilter);
  const [{ data }, allCells] = await Promise.all([q, getAllCells()]);
  const cellList = allCells.filter((c) => isReportCell(c.name));
  const rows = (data ?? []) as Row[];

  // 최근 7일 제출 현황
  const today = todayKST();
  const weekStart = addDays(today, -6);
  const activeCells = cellList.filter((c) => c.is_active).map((c) => c.name);
  const recent = new Set(rows.filter((r) => r.meeting_date >= weekStart).map((r) => r.cell));
  const missing = activeCells.filter((c) => !recent.has(c));

  const allCellNames = [...new Set([...cellList.map((c) => c.name), ...rows.map((r) => r.cell)])].filter(isReportCell);

  const groups = new Map<string, Row[]>();
  if (view === "date") {
    for (const r of rows) groups.set(r.meeting_date, [...(groups.get(r.meeting_date) ?? []), r]);
  } else {
    for (const name of allCellNames) groups.set(name, []);
    for (const r of rows) groups.set(r.cell, [...(groups.get(r.cell) ?? []), r]);
    if (cellFilter) for (const k of [...groups.keys()]) if (k !== cellFilter) groups.delete(k);
  }

  const href = (v: string, c = cellFilter) => {
    const p = new URLSearchParams({ view: v });
    if (c) p.set("cell", c);
    return `/admin/cell-reports?${p}`;
  };

  return (
    <Container className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">주간 셀, 부서 보고서</h1>
          <p className="mt-1 text-sm text-gray-500">
            셀리더가 제출한 보고서입니다. 셀리더 지정은 성도 관리 › 성도 정보에서 합니다.
          </p>
        </div>
        <div className="flex rounded-lg border border-gray-200 bg-white p-1 text-sm">
          {[
            ["date", "날짜별로 보기"],
            ["cell", "셀별로 보기"],
          ].map(([v, label]) => (
            <Link
              key={v}
              href={href(v)}
              className={`rounded-md px-3 py-1.5 font-medium ${view === v ? "bg-brand-600 text-white" : "text-gray-600 hover:bg-gray-50"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {/* 셀 고르기 */}
      <div className="mt-5 flex flex-wrap gap-2 text-sm">
        <Link
          href={href(view, "")}
          className={`rounded-full px-3 py-1 ${!cellFilter ? "bg-brand-50 font-semibold text-brand-700" : "text-gray-600 hover:bg-gray-100"}`}
        >
          전체 셀
        </Link>
        {allCellNames.map((c) => (
          <Link
            key={c}
            href={href(view, c)}
            className={`rounded-full px-3 py-1 ${cellFilter === c ? "bg-brand-50 font-semibold text-brand-700" : "text-gray-600 hover:bg-gray-100"}`}
          >
            {c}
          </Link>
        ))}
      </div>

      {!cellFilter && activeCells.length > 0 && (
        <p className="mt-4 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-700">
          최근 7일({formatShortDate(kstIso(weekStart))}~) 제출: <strong>{activeCells.length - missing.length}</strong> / {activeCells.length}개 셀
          {missing.length > 0 && <span className="text-gray-500"> · 아직 안 낸 셀: {missing.join(", ")}</span>}
        </p>
      )}

      {rows.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">아직 제출된 셀보고서가 없습니다.</p>
      ) : (
        <div className="mt-6 space-y-6">
          {[...groups.entries()].map(([key, list]) => (
            <section key={key}>
              <h2 className="mb-2 flex items-baseline gap-2 text-base font-bold text-gray-900">
                {view === "date" ? formatDate(kstIso(key)) : key}
                <span className="text-sm font-normal text-gray-500">{list.length}건</span>
              </h2>
              {list.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 px-4 py-3 text-sm text-gray-400">제출된 보고서가 없습니다.</p>
              ) : (
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
                  {list.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/admin/cell-reports/${r.id}`}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm hover:bg-gray-50"
                      >
                        <span className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            {view === "date" ? r.cell : formatShortDate(kstIso(r.meeting_date))}
                          </span>
                          <span className="text-gray-500">{r.reporter_name}</span>
                        </span>
                        <span className="flex items-center gap-2 text-gray-600">
                          {r.meeting_type === "skip" ? (
                            <span className="text-gray-400">이번 주 쉼</span>
                          ) : (
                            <>
                              {MEETING_LABEL[r.meeting_type]} · <strong className="text-gray-900">{r.total_count}명</strong>
                              {r.newcomer_count > 0 && <span className="text-leaf-700">첫 참석 {r.newcomer_count}</span>}
                            </>
                          )}
                          {r.care_request === "visit" && (
                            <span className="rounded-full bg-accent-100 px-2 py-0.5 text-xs font-semibold text-accent-700">심방 요청</span>
                          )}
                          {r.care_request === "call" && (
                            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">전화 요청</span>
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
      {rows.length >= 300 && <p className="mt-4 text-center text-xs text-gray-400">최근 300건까지 보입니다. 셀을 골라 보면 더 볼 수 있습니다.</p>}
    </Container>
  );
}
