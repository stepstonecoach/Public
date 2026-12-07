import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { WEEKDAYS, monthRange, weekday } from "@/lib/calendar";
import { daysInMonth, todayKST } from "@/lib/meditations";

export const dynamic = "force-dynamic";

/** 한 달치 본문·해설 엑셀 양식 (지금 입력된 내용이 채워져 있음) */
export async function GET(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const m = request.nextUrl.searchParams.get("month") ?? "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : todayKST().slice(0, 7);
  const [from, to] = monthRange(month);

  const [{ data: readings }, { data: comments }] = await Promise.all([
    supabase.from("daily_readings").select("reading_date, reference, title, scripture").gte("reading_date", from).lte("reading_date", to),
    supabase.from("commentaries").select("reading_date, body").gte("reading_date", from).lte("reading_date", to),
  ]);
  const r = new Map(((readings ?? []) as { reading_date: string; reference: string; title: string | null; scripture: string | null }[]).map((x) => [x.reading_date, x]));
  const c = new Map(((comments ?? []) as { reading_date: string; body: string }[]).map((x) => [x.reading_date, x.body]));

  const wb = new ExcelJS.Workbook();
  wb.creator = "church-web";
  const ws = wb.addWorksheet(`${month} 본문·해설`, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "날짜", key: "date", width: 12 },
    { header: "요일", key: "dow", width: 5 },
    { header: "본문 범위", key: "ref", width: 22 },
    { header: "본문 제목", key: "title", width: 24 },
    { header: "본문 내용 (개역개정)", key: "text", width: 70 },
    { header: "본문 해설", key: "comment", width: 70 },
  ];
  for (const d of daysInMonth(month)) {
    const x = r.get(d);
    ws.addRow({ date: d, dow: WEEKDAYS[weekday(d)], ref: x?.reference ?? "", title: x?.title ?? "", text: x?.scripture ?? "", comment: c.get(d) ?? "" });
  }
  ws.getColumn("date").numFmt = "@";
  ["text", "comment", "title"].forEach((k) => (ws.getColumn(k).alignment = { wrapText: true, vertical: "top" }));
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF237AA3" } };

  const guide = wb.addWorksheet("작성 안내");
  guide.getColumn(1).width = 100;
  [
    "매일묵상 본문·해설 한 달 입력 양식",
    "",
    "1. 날짜는 바꾸지 마세요. 한 줄이 하루입니다.",
    "2. 본문 범위 예) 이사야 50:4-51:8   (묵상 계획표 스크린샷으로 이미 들어가 있으면 그대로 두세요)",
    "3. 본문 내용은 개역개정 본문을 붙여 넣으세요. 절마다 줄을 바꾸려면 셀 안에서 Alt+Enter",
    "4. 본문 해설은 '본문 해설' 버튼을 누르면 보이는 글입니다.",
    "5. 빈 칸은 '바꾸지 않음'입니다. 이미 입력된 내용을 지우려면 관리자 화면에서 그 날짜를 열어 지워 주세요.",
    "6. 다 쓰면 .xlsx 그대로 저장해 관리자 > 본문·해설 관리 > '엑셀로 한 달 입력'에서 올립니다.",
  ].forEach((t, i) => {
    const row = guide.addRow([t]);
    if (i === 0) row.font = { bold: true, size: 13 };
  });

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `매일묵상_${month}.xlsx`;
  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="readings-${month}.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
