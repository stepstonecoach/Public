import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { EVENT_COLUMNS, WEEKDAYS, isSunday, monthRange, sortEvents, weekday } from "@/lib/calendar";
import { addDays, isValidDate, todayKST } from "@/lib/meditations";
import type { CalendarEvent, SundayDuty } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_DAYS = 366;

/**
 * 달력 일괄 업데이트 양식 — 고른 기간의 '매일'을 한 줄씩 (한 날 일정이 여럿이면 그만큼 줄)
 * 날짜 | 요일 | 시간 | 행사·모임 | 장소 | 대표기도자 | 봉사 담당자 — 지금 입력된 내용이 채워져 있음
 */
export async function GET(request: NextRequest) {
  const { supabase } = await requireAdmin();
  const sp = request.nextUrl.searchParams;
  const [m0, m1] = monthRange(todayKST().slice(0, 7));
  let from = isValidDate(sp.get("from") ?? "") ? sp.get("from")! : m0;
  let to = isValidDate(sp.get("to") ?? "") ? sp.get("to")! : m1;
  if (to < from) [from, to] = [to, from];
  if (to > addDays(from, MAX_DAYS - 1)) to = addDays(from, MAX_DAYS - 1);

  const [e, d] = await Promise.all([
    supabase.from("calendar_events").select(EVENT_COLUMNS).gte("event_date", from).lte("event_date", to),
    supabase.from("sunday_duties").select("duty_date, prayer_leader, servers").gte("duty_date", from).lte("duty_date", to),
  ]);
  if (e.error || d.error) return new Response(`조회 오류: ${(e.error ?? d.error)!.message}`, { status: 500 });
  const byDate = new Map<string, CalendarEvent[]>();
  for (const ev of sortEvents((e.data ?? []) as CalendarEvent[])) byDate.set(ev.event_date, [...(byDate.get(ev.event_date) ?? []), ev]);
  const duty = new Map(((d.data ?? []) as SundayDuty[]).map((x) => [x.duty_date, x]));

  const wb = new ExcelJS.Workbook();
  wb.creator = "church-web";
  const ws = wb.addWorksheet("그레이스 달력", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "날짜", key: "date", width: 12 },
    { header: "요일", key: "dow", width: 5 },
    { header: "시간", key: "time", width: 8 },
    { header: "행사·모임", key: "title", width: 30 },
    { header: "장소", key: "place", width: 14 },
    { header: "대표기도자", key: "prayer", width: 14 },
    { header: "봉사 담당자", key: "servers", width: 45 },
  ];

  const sundayFill: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDF0DC" } };
  const grayFill: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const list = byDate.get(date) ?? [];
    const sunday = isSunday(date);
    const dt = duty.get(date);
    const lines = list.length ? list : [null];
    lines.forEach((ev, i) => {
      const row = ws.addRow({
        date,
        dow: WEEKDAYS[weekday(date)],
        time: ev?.start_time?.slice(0, 5) ?? "",
        title: ev?.title ?? "",
        place: ev?.place ?? "",
        prayer: sunday && i === 0 ? (dt?.prayer_leader ?? "") : "",
        servers: sunday && i === 0 ? (dt?.servers ?? "") : "",
      });
      if (sunday) {
        row.eachCell({ includeEmpty: true }, (c) => (c.fill = sundayFill));
        row.getCell("dow").font = { bold: true, color: { argb: "FFB06D12" } };
      } else {
        // 주일이 아닌 날은 대표기도·봉사 칸을 회색으로 (입력하지 않음)
        row.getCell("prayer").fill = grayFill;
        row.getCell("servers").fill = grayFill;
      }
    });
  }
  ws.getColumn("date").numFmt = "@";
  ws.getColumn("time").numFmt = "@";
  ws.getColumn("servers").alignment = { wrapText: true, vertical: "top" };
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF237AA3" } };

  const guide = wb.addWorksheet("작성 안내");
  guide.getColumn(1).width = 100;
  [
    "그레이스 달력 일괄 업데이트 양식",
    "",
    "1. 한 줄이 하루입니다. 고른 기간의 모든 날짜가 들어 있고, 지금 입력된 일정이 채워져 있습니다. (주일은 노란색)",
    "2. 행사·모임은 '행사·모임' 칸에 이름을, 필요하면 '시간'(예: 14:00 또는 오후 2시)과 '장소'를 적습니다.",
    "3. 하루에 일정이 여럿이면 그 날짜 줄을 복사해 아래에 한 줄 더 넣고 적으세요. (날짜 칸은 같게)",
    "4. 대표기도자 · 봉사 담당자는 주일 줄에만 적습니다. 두 칸을 비우면 그 주일 담당자가 지워집니다.",
    "5. 파일에 있는 날짜의 행사·모임은 파일 내용으로 바뀝니다. 행사·모임 칸을 비우면 그 날 일정이 지워집니다.",
    "   파일에서 지운(빠진) 날짜는 바뀌지 않습니다.",
    "6. 다 고친 뒤 .xlsx 그대로 저장해 관리자 > 그레이스 달력 > '달력 일괄 업데이트'에서 올리면 한꺼번에 반영됩니다.",
  ].forEach((t, i) => {
    const row = guide.addRow([t]);
    if (i === 0) row.font = { bold: true, size: 13 };
  });

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `그레이스달력_${from}_${to}.xlsx`;
  return new Response(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="grace-calendar.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
