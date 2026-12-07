import { addDays, daysInMonth } from "@/lib/meditations";

export const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** YYYY-MM-DD 의 요일 (0 = 주일) */
export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const isSunday = (date: string) => weekday(date) === 0;

/** 달력 칸: 주 단위 배열, 앞뒤 빈칸은 null */
export function monthWeeks(month: string): (string | null)[][] {
  const days = daysInMonth(month);
  const cells: (string | null)[] = [...Array(weekday(days[0])).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** 월(YYYY-MM)의 첫날·마지막날 */
export function monthRange(month: string): [string, string] {
  const days = daysInMonth(month);
  return [days[0], days[days.length - 1]];
}

/** from~to 사이의 모든 주일 */
export function sundaysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  let d = addDays(from, (7 - weekday(from)) % 7);
  while (d <= to) {
    out.push(d);
    d = addDays(d, 7);
  }
  return out;
}

/** 엑셀에서 읽은 날짜 값 → YYYY-MM-DD (못 읽으면 null) */
export function normalizeDate(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    // 엑셀 날짜는 그 날 0시(UTC)로 들어옴
    return v.toISOString().slice(0, 10);
  }
  if (typeof v === "number" && v > 20000 && v < 80000) {
    // 엑셀 일련번호 (1900 날짜 체계)
    return new Date(Date.UTC(1899, 11, 30) + v * 86400000).toISOString().slice(0, 10);
  }
  const s = String(v ?? "").trim();
  const m = s.match(/^(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/);
  if (!m) return null;
  return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
}
