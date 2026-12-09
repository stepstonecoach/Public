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
  const ws = wb.addWorksheet(`${month} 본문 해설`, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "날짜", key: "date", width: 12 },
    { header: "요일", key: "dow", width: 5 },
    { header: "본문 범위", key: "ref", width: 24 },
    { header: "본문 해설", key: "comment", width: 90 },
  ];
  for (const d of daysInMonth(month)) {
    const x = r.get(d);
    const row = ws.addRow({ date: d, dow: WEEKDAYS[weekday(d)], ref: x?.reference ?? "", comment: c.get(d) ?? "" });
    // 날짜·요일·본문 범위는 참고용 (회색, 고칠 수 없음) — '본문 해설' 칸만 입력
    ["date", "dow", "ref"].forEach((k) => {
      const cell = row.getCell(k);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
      cell.font = { color: { argb: "FF4B5563" } };
    });
    row.getCell("comment").protection = { locked: false };
  }
  ws.getColumn("date").numFmt = "@";
  ws.getColumn("comment").alignment = { wrapText: true, vertical: "top" };
  ws.getColumn("ref").alignment = { vertical: "top" };
  // 시트 보호(암호 없음): 해설 칸만 입력 가능. 필요하면 엑셀 '검토 > 시트 보호 해제'
  await ws.protect("", { selectLockedCells: true, selectUnlockedCells: true, formatColumns: true, formatRows: true });
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF237AA3" } };

  // 칸마다 테두리 (행·열 구분)
  const line = { style: "thin" as const, color: { argb: "FF9CA3AF" } };
  ws.eachRow({ includeEmpty: false }, (row) => {
    for (let c = 1; c <= 4; c++) {
      const cell = row.getCell(c);
      cell.border = { top: line, left: line, bottom: line, right: line };
      // 모든 칸 위쪽 맞춤 (해설 칸은 줄 바꿈 유지)
      cell.alignment = { ...(cell.alignment ?? {}), vertical: "top", ...(c === 4 ? { wrapText: true } : {}) };
    }
  });

  const guide = wb.addWorksheet("작성 안내");
  guide.getColumn(1).width = 100;
  [
    "매일묵상 본문 해설 한 달 입력 양식",
    "",
    "1. 한 줄이 하루입니다. 날짜·요일·본문 범위(회색)는 참고용이라 고칠 수 없습니다.",
    "2. '본문 해설' 칸만 적어 주세요. 칸 안에서 줄을 바꾸려면 Alt+Enter",
    "3. 본문 내용(개역개정)은 관리자 화면에서 본문 범위대로 자동으로 채워지므로 적지 않습니다.",
    "4. 빈 칸은 '바꾸지 않음'입니다. 이미 입력된 해설을 지우려면 관리자 화면에서 그 날짜를 열어 지워 주세요.",
    "5. 다 쓰면 .xlsx 그대로 저장해 관리자 > 본문·해설 관리 > '본문 해설을 엑셀로 한 달 입력'에서 올립니다.",
  ].forEach((t, i) => {
    const row = guide.addRow([t]);
    if (i === 0) row.font = { bold: true, size: 13 };
  });

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `본문해설_${month}.xlsx`;
  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="readings-${month}.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
