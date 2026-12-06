import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { applyMemberFilters, EXPORT_COLUMNS, parseMemberFilters } from "@/lib/members";
import { todayKST } from "@/lib/meditations";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

/** 관리자 성도 목록과 같은 검색 조건으로 엑셀(.xlsx) 다운로드 */
export async function GET(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const sp = Object.fromEntries(request.nextUrl.searchParams.entries());
  const filters = parseMemberFilters(sp);

  // Supabase는 한 번에 최대 1000행 → 나눠서 모두 가져오기
  const rows: Profile[] = [];
  const CHUNK = 1000;
  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await applyMemberFilters(supabase.from("profiles").select("*"), filters).range(
      from,
      from + CHUNK - 1,
    );
    if (error) return new Response(`조회 오류: ${error.message}`, { status: 500 });
    rows.push(...((data ?? []) as Profile[]));
    if (!data || data.length < CHUNK) break;
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "church-web";
  const ws = wb.addWorksheet("성도명단", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = EXPORT_COLUMNS.map((c, i) => ({ header: c.header, key: `c${i}`, width: c.width }));
  for (const p of rows) {
    ws.addRow(Object.fromEntries(EXPORT_COLUMNS.map((c, i) => [`c${i}`, c.value(p) ?? ""])));
  }
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF237AA3" } };
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: EXPORT_COLUMNS.length } };

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `성도명단_${todayKST()}.xlsx`;

  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="members.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
