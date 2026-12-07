import type { Notice, PopupRepeat } from "@/lib/types";

export const REPEAT_OPTIONS: { value: PopupRepeat; label: string }[] = [
  { value: "daily", label: "매일" },
  { value: "weekly", label: "주간" },
  { value: "monthly", label: "월간" },
  { value: "custom", label: "직접 선택" },
];
export const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

type Schedule = Pick<Notice, "popup" | "popup_start" | "popup_until" | "popup_repeat" | "popup_weekdays" | "popup_monthdays" | "popup_dates">;

/** 오늘(YYYY-MM-DD, 한국시간) 팝업을 띄울 날인지 */
export function isPopupDay(n: Schedule, today: string): boolean {
  if (!n.popup) return false;
  if (n.popup_start && today < n.popup_start) return false;
  if (n.popup_until && today > n.popup_until) return false;
  const d = new Date(`${today}T00:00:00Z`);
  switch (n.popup_repeat ?? "daily") {
    case "weekly":
      return (n.popup_weekdays ?? []).includes(d.getUTCDay());
    case "monthly":
      return (n.popup_monthdays ?? []).includes(d.getUTCDate());
    case "custom":
      return (n.popup_dates ?? []).includes(today);
    default:
      return true;
  }
}

/** 관리자 목록용 한 줄 설명. 예) "12/8~12/31 · 매주 일" */
export function describeSchedule(n: Schedule): string {
  if (!n.popup) return "";
  const md = (s: string) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`;
  const range = n.popup_start || n.popup_until ? `${n.popup_start ? md(n.popup_start) : "지금"}~${n.popup_until ? md(n.popup_until) : ""}` : "";
  const rep =
    n.popup_repeat === "weekly"
      ? `매주 ${[...(n.popup_weekdays ?? [])].sort().map((w) => WEEKDAY_LABELS[w]).join("·")}`
      : n.popup_repeat === "monthly"
        ? `매월 ${[...(n.popup_monthdays ?? [])].sort((a, b) => a - b).join("·")}일`
        : n.popup_repeat === "custom"
          ? `${(n.popup_dates ?? []).length}일 지정`
          : "매일";
  return [range, rep].filter(Boolean).join(" · ");
}
