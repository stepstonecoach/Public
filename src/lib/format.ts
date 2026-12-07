const TZ = "Asia/Seoul";

/** 2025년 1월 5일 (일) */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("ko-KR", {
    timeZone: TZ,
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
  const weekday = new Intl.DateTimeFormat("ko-KR", { timeZone: TZ, weekday: "short" }).format(d);
  return `${date} (${weekday})`;
}

/** 2025.01.05 */
export function formatShortDate(iso: string): string {
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}.${get("month")}.${get("day")}`;
}

/** 월별 묶음 제목: 2025년 1월 */
export function monthLabel(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: TZ,
    year: "numeric",
    month: "long",
  }).format(new Date(iso));
}

/** "2026.12.08 오후 3:05" (한국 시간) */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const time = new Intl.DateTimeFormat("ko-KR", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(d);
  return `${formatShortDate(iso)} ${time}`;
}
