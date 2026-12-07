import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { getAllCells, getMissions } from "@/lib/cells";
import { AddCellForm, CellRow } from "./forms";

export default async function CellsPage() {
  const { supabase } = await requireAdmin();
  const [cells, missions] = await Promise.all([getAllCells(), getMissions()]);

  // 소속기관별 배정 인원
  const { data: rows } = await supabase.from("profiles").select("cell").not("cell", "is", null);
  const counts = new Map<string, number>();
  for (const r of (rows ?? []) as { cell: string }[]) counts.set(r.cell, (counts.get(r.cell) ?? 0) + 1);
  const unknown = [...counts.keys()].filter((name) => !cells.some((c) => c.name === name));

  return (
    <Container className="mt-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">소속기관 관리 (셀처치 · 부서)</h1>
      <p className="mt-1 text-sm text-gray-500">
        여기에서 추가한 이름이 성도 등록 양식과 성도 정보 수정 화면의 선택지가 됩니다. 순서는 숫자가 작을수록 위에 나옵니다.
      </p>

      <AddCellForm />

      <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200">
        <div className="hidden grid-cols-[5rem_1fr_8rem_6rem_5rem_auto] gap-3 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-500 sm:grid">
          <span>순서</span>
          <span>이름</span>
          <span>협력선교지</span>
          <span>등록 양식</span>
          <span className="text-right">배정 인원</span>
          <span />
        </div>
        {cells.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-gray-500">등록된 소속기관이 없습니다. 위에서 추가해 주세요.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {cells.map((c) => (
              <CellRow key={c.id} cell={c} members={counts.get(c.name) ?? 0} missions={missions} />
            ))}
          </ul>
        )}
      </div>

      {unknown.length > 0 && (
        <p className="mt-4 rounded-xl bg-accent-100 px-4 py-3 text-sm text-accent-700">
          목록에 없는 소속으로 배정된 성도가 있습니다: {unknown.map((n) => `${n}(${counts.get(n)}명)`).join(", ")}. 같은 이름으로
          추가하면 목록에 연결됩니다.
        </p>
      )}
    </Container>
  );
}
