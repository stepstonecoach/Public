import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import CellReportForm from "@/components/CellReportForm";
import { deleteCellReport } from "@/lib/actions/cellReport";
import { requireCellLeader } from "@/lib/auth";
import { getActiveCellNames, getCellMissionMap } from "@/lib/cells";
import { formatDate } from "@/lib/format";
import { kstIso, todayKST } from "@/lib/meditations";
import type { CellReport } from "@/lib/types";

export const metadata: Metadata = { title: "셀보고서 수정" };
export const dynamic = "force-dynamic";

export default async function EditCellReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, profile } = await requireCellLeader(`/cell-report/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await supabase.from("cell_reports").select("*").eq("id", id).eq("author_id", user.id).maybeSingle();
  const report = data as CellReport | null;
  if (!report) notFound();
  const [cells, missionByCell] = await Promise.all([getActiveCellNames(), getCellMissionMap()]);

  return (
    <Container className="mt-6 max-w-3xl">
      <Link href="/cell-report" className="text-sm text-gray-500 hover:text-brand-700">
        ← 내 보고서 목록
      </Link>
      <div className="mt-3 mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">셀보고서 수정</h1>
          <p className="mt-1 text-sm text-gray-500">
            {report.cell} · {formatDate(kstIso(report.meeting_date))}
          </p>
        </div>
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">이 보고서 삭제</summary>
          <form action={deleteCellReport} className="absolute right-0 z-10 mt-1 w-56 rounded-xl border border-red-100 bg-white p-3 text-sm shadow-lg">
            <input type="hidden" name="id" value={report.id} />
            <p className="text-gray-700">삭제하면 되돌릴 수 없습니다.</p>
            <button className="mt-2 w-full rounded-lg bg-red-600 py-2 font-semibold text-white hover:bg-red-700">삭제</button>
          </form>
        </details>
      </div>
      <CellReportForm
        cells={cells}
        defaultCell={profile.cell ?? ""}
        reporterName={profile.name}
        today={todayKST()}
        missionByCell={missionByCell}
        report={report}
      />
    </Container>
  );
}
