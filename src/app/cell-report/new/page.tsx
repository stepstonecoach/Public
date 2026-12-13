import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import CellReportForm from "@/components/CellReportForm";
import { requireCellLeader } from "@/lib/auth";
import { getCellMissionMap, getReportCellNames } from "@/lib/cells";
import { todayKST } from "@/lib/meditations";

export const metadata: Metadata = { title: "주간 셀, 부서 보고서 쓰기" };
export const dynamic = "force-dynamic";

export default async function NewCellReportPage() {
  const { profile } = await requireCellLeader("/cell-report/new");
  const [cells, missionByCell] = await Promise.all([getReportCellNames(), getCellMissionMap()]);
  const defaultCell = profile.cell && cells.includes(profile.cell) ? profile.cell : "";

  return (
    <Container className="mt-6 max-w-3xl">
      <Link href="/cell-report" className="text-sm text-gray-500 hover:text-brand-700">
        ← 내 보고서 목록
      </Link>
      <div className="mt-3 mb-6 rounded-2xl bg-brand-800 px-5 py-6 text-white sm:px-6">
        <p className="text-sm font-semibold text-accent-300">셀, 부서 사역</p>
        <h1 className="mt-1 text-3xl font-bold">주간 셀, 부서 보고서</h1>
        <p className="mt-2 text-brand-50">셀이나 부서를 고르고 모임 시간과 참석자 이름을 적어 주세요. 기도제목까지 적고 제출하면 교역자가 확인합니다.</p>
      </div>
      <CellReportForm
        cells={cells}
        defaultCell={defaultCell}
        reporterName={profile.name}
        today={todayKST()}
        missionByCell={missionByCell}
      />
    </Container>
  );
}
