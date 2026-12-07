import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { MONTH_RE, WEEKDAYS, monthRange, sundaysBetween, weekday } from "@/lib/calendar";
import { todayKST } from "@/lib/meditations";
import type { SundayDuty } from "@/lib/types";

export const dynamic = "force-dynamic";

/** 주일 대표기도자·봉사 담당자 엑셀 양식 — 고른 기간의 모든 주일과 지금 입력된 내용을 채워서 내려줌 */
export async function GET(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const sp = request.nextUrl.searchParams;
  const thisMonth = todayKST().slice(0, 7);
  let fromMonth = MONTH_RE.test(sp.get("from") ?? "") ? sp.get("from")! : thisMonth;
  let toMonth = MONTH_RE.test(sp.get("to") ?? "") ? sp.get("to")! : fromMonth;
  if (toMonth < fromMonth) [fromMonth, toMonth] = [toMonth, fromMonth];
  // 최대 2년치
  const maxTo = `${Number(fromMonth.slice(0, 4)) + 2}-${fromMonth.slice(5)}`;
  if (toMonth > maxTo) toMonth = maxTo;

  const from = monthRange(fromMonth)[0];
  const to = monthRange(toMonth)[1];
  const { data, error } = await supabase
    .from("sunday_duties")
    .select("duty_date, prayer_leader, servers")
    .gte("duty_date", from)
    .lte("duty_date", to);
  if (error) return new Response(`조회 오류: ${error.message}`, { status: 500 });
  const map = new Map(((data ?? []) as SundayDuty[]).map((d) => [d.duty_date, d]));

  const wb = new ExcelJS.Workbook();
  wb.creator = "church-web";
  const ws = wb.addWorksheet("주일 섬김", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "날짜", key: "date", width: 13 },
    { header: "요일", key: "dow", width: 6 },
    { header: "대표기도자", key: "prayer", width: 16 },
    { header: "봉사 담당자", key: "servers", width: 60 },
  ];
  for (const date of sundaysBetween(from, to)) {
    const d = map.get(date);
    // 날짜는 글자로 넣어 시간대 문제 없이 그대로 읽히게 함
    ws.addRow({ date, dow: WEEKDAYS[weekday(date)], prayer: d?.prayer_leader ?? "", servers: d?.servers ?? "" });
  }
  ws.getColumn("date").numFmt = "@";
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF237AA3" } };
  ws.getColumn("servers").alignment = { wrapText: true, vertical: "top" };

  const guide = wb.addWorksheet("작성 안내");
  guide.getColumn(1).width = 90;
  [
    "주일 대표기도자 · 봉사 담당자 일괄 입력 양식",
    "",
    "1. '주일 섬김' 시트의 '대표기도자', '봉사 담당자' 칸만 고쳐 주세요. 날짜는 바꾸지 마세요.",
    "2. 봉사 담당자는 한 칸에 자유롭게 적습니다. 예) 안내: 김OO, 박OO / 식당: 이OO",
    "3. 두 칸을 모두 비우면 그 주일의 담당자가 지워집니다.",
    "4. 다 고친 뒤 저장해서 관리자 > 그레이스 달력 > '엑셀 일괄 업데이트'에서 올리면 한꺼번에 반영됩니다.",
    "5. 파일 형식은 .xlsx 그대로 저장해 주세요.",
  ].forEach((t, i) => {
    const row = guide.addRow([t]);
    if (i === 0) row.font = { bold: true, size: 13 };
  });

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `주일섬김_${fromMonth}${toMonth !== fromMonth ? `_${toMonth}` : ""}.xlsx`;
  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="sunday-duties.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
