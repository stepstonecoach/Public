import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import { requireCellLeader } from "@/lib/auth";
import { MEETING_LABEL } from "@/lib/cellReports";
import { formatShortDate } from "@/lib/format";
import { kstIso } from "@/lib/meditations";
import type { CellReport } from "@/lib/types";

export const metadata: Metadata = { title: "주간 셀, 부서 보고서" };
export const dynamic = "force-dynamic";

const SAVED: Record<string, string> = {
  new: "셀보고서를 제출했습니다. 수고하셨습니다!",
  updated: "수정한 내용을 저장했습니다.",
  deleted: "보고서를 삭제했습니다.",
};

export default async function CellReportListPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { supabase, user } = await requireCellLeader("/cell-report");
  const { saved } = await searchParams;
  const { data } = await supabase
    .from("cell_reports")
    .select("id, cell, meeting_date, meeting_type, total_count, care_request, updated_at")
    .eq("author_id", user.id)
    .order("meeting_date", { ascending: false })
    .limit(100);
  const reports = (data ?? []) as Pick<CellReport, "id" | "cell" | "meeting_date" | "meeting_type" | "total_count" | "care_request">[];

  return (
    <Container className="mt-8 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">주간 셀, 부서 보고서</h1>
          <p className="mt-1 text-sm text-gray-500">셀 모임 소식과 기도제목을 교역자에게 전합니다. 제출한 보고서는 본인과 관리자만 볼 수 있습니다.</p>
        </div>
        <Link href="/cell-report/new" className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          + 이번 주 보고서 쓰기
        </Link>
      </div>

      {saved && SAVED[saved] && <p className="mt-5 rounded-lg bg-leaf-100 px-4 py-3 text-sm text-leaf-700">{SAVED[saved]}</p>}

      <h2 className="mt-8 text-sm font-semibold text-gray-500">내가 제출한 보고서</h2>
      {reports.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-gray-50 px-5 py-8 text-center text-gray-500">아직 제출한 보고서가 없습니다.</p>
      ) : (
        <ul className="mt-3 divide-y divide-gray-100 rounded-2xl border border-gray-200">
          {reports.map((r) => (
            <li key={r.id}>
              <Link href={`/cell-report/${r.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50">
                <span>
                  <span className="font-semibold text-gray-900">{formatShortDate(kstIso(r.meeting_date))}</span>
                  <span className="ml-2 text-sm text-gray-600">{r.cell}</span>
                </span>
                <span className="text-sm text-gray-500">
                  {r.meeting_type === "skip" ? "이번 주 쉼" : `${MEETING_LABEL[r.meeting_type]} · ${r.total_count}명`}
                  {r.care_request === "visit" && <span className="ml-2 rounded-full bg-accent-100 px-2 py-0.5 text-xs text-accent-700">심방 요청</span>}
                  <span className="ml-2 text-brand-700">수정 →</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
