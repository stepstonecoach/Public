import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import CellReportView from "@/components/CellReportView";
import { church } from "@/data/church";
import { adminDeleteCellReport } from "@/lib/actions/cellReport";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import type { CellReport } from "@/lib/types";

export default async function AdminCellReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await supabase.from("cell_reports").select("*").eq("id", id).maybeSingle();
  const report = data as CellReport | null;
  if (!report) notFound();

  return (
    <Container className="mt-6 max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3 text-sm">
        <Link href={`/admin/cell-reports?view=cell&cell=${encodeURIComponent(report.cell)}`} className="text-gray-500 hover:text-brand-700">
          ← {report.cell} 보고서 목록
        </Link>
        <span className="text-xs text-gray-400">제출 {formatDateTime(report.created_at)}</span>
      </div>
      <CellReportView report={report} partnerMission={church.partnerMission} />
      <details className="mt-6 text-right">
        <summary className="inline-block cursor-pointer list-none rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">보고서 삭제</summary>
        <form action={adminDeleteCellReport} className="mt-2 inline-flex items-center gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm">
          <input type="hidden" name="id" value={report.id} />
          <span className="text-red-700">삭제하면 되돌릴 수 없습니다.</span>
          <button className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700">삭제</button>
        </form>
      </details>
    </Container>
  );
}
