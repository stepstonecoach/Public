import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { loadTalentRows, parseTalentFilters } from "@/lib/talentAdmin";
import { talentYear } from "@/lib/talents";
import { PLAN_TOTAL } from "@/data/readingPlan";

export const dynamic = "force-dynamic";

const kst = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short" }).format(new Date(iso)) : "";

/** 달란트 현황 엑셀 — 화면과 같은 조건 */
export async function GET(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const f = parseTalentFilters(Object.fromEntries(request.nextUrl.searchParams.entries()), talentYear());
  const { rows, error } = await loadTalentRows(supabase, f);
  if (error) return new Response(`조회 오류: ${error}`, { status: 500 });

  const wb = new ExcelJS.Workbook();
  wb.creator = "church-web";
  const ws = wb.addWorksheet(`${f.year} 달란트`, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "순위", key: "rank", width: 7 },
    { header: "이름", key: "name", width: 14 },
    { header: "소속", key: "cell", width: 16 },
    { header: `성경일독(/${PLAN_TOTAL})`, key: "reading", width: 14 },
    { header: "묵상 노트(일)", key: "meditation", width: 13 },
    { header: "달란트 합계", key: "total", width: 12 },
    { header: "최근 적립", key: "last", width: 20 },
  ];
  rows.forEach((r, i) =>
    ws.addRow({ rank: i + 1, name: r.name, cell: r.cell ?? "", reading: r.reading, meditation: r.meditation, total: r.total, last: kst(r.last_at) }),
  );
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF237AA3" } };
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 7 } };

  const buf = await wb.xlsx.writeBuffer();
  const filename = encodeURIComponent(`달란트현황_${f.year}.xlsx`);
  return new Response(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="talents.xlsx"; filename*=UTF-8''${filename}`,
      "Cache-Control": "no-store",
    },
  });
}
