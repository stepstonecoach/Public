import type { CareRequest, CellAttendee, CellProspect, MeetingType } from "@/lib/types";

export const MEETING_TYPES: { value: MeetingType; label: string }[] = [
  { value: "offline", label: "대면 모임" },
  { value: "online", label: "온라인 모임" },
  { value: "skip", label: "이번 주 쉼" },
];

export const CARE_REQUESTS: { value: CareRequest; label: string }[] = [
  { value: "none", label: "요청 없음" },
  { value: "call", label: "리더에게 전화" },
  { value: "visit", label: "심방 요청" },
];

export const MEETING_LABEL: Record<MeetingType, string> = { offline: "대면", online: "온라인", skip: "쉼" };
export const CARE_LABEL: Record<CareRequest, string> = { none: "요청 없음", call: "리더에게 전화", visit: "심방 요청" };

export const MAX_ATTENDEES = 10;
export const MAX_PROSPECTS = 10;

const clip = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** 폼에서 온 참석자 JSON → 이름이 있는 사람만 최대 10명 */
export function parseAttendees(raw: string): CellAttendee[] {
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((a) => ({ name: clip(a?.name, 30), attended: a?.attended !== false }))
      .filter((a) => a.name)
      .slice(0, MAX_ATTENDEES);
  } catch {
    return [];
  }
}

/** 폼에서 온 태신자 JSON → 내용이 있는 것만 */
export function parseProspects(raw: string): CellProspect[] {
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((p) => ({
        member: clip(p?.member, 30),
        name: clip(p?.name, 30),
        relation: clip(p?.relation, 30),
        address: clip(p?.address, 200),
        phone: clip(p?.phone, 30),
        note: String(p?.note ?? "").trim().slice(0, 1000),
      }))
      .filter((p) => p.member || p.name || p.relation || p.address || p.phone || p.note)
      .slice(0, MAX_PROSPECTS);
  } catch {
    return [];
  }
}

export const count = (v: unknown) => Math.max(0, Math.min(999, Math.trunc(Number(v) || 0)));

/** 전체 참석 = 명단에서 출석 체크한 사람 + 명단 외 참석 */
export function totalCount(attendees: CellAttendee[], extra: number) {
  return attendees.filter((a) => a.attended).length + extra;
}

/** "19:30:00" → "오후 7:30" */
export function formatTime(t: string | null): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  if (Number.isNaN(h)) return "";
  const ampm = h < 12 ? "오전" : "오후";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${hh}:${String(m).padStart(2, "0")}`;
}
