/**
 * 온라인 교적카드 입력값 정리·검증 (성도 등록과 관리자 수정이 함께 사용)
 * 화면에서 보낸 값은 믿지 않고, 허용된 선택지·길이·형식만 통과시킵니다.
 */
import {
  BAPTISM,
  BIRTH_CALENDARS,
  FAMILY_RELATIONS,
  GENDERS,
  HOUSEHOLD_RELATIONS,
  MINISTRIES,
  POSITIONS,
  REGISTRATION_TYPES,
  TRAININGS,
} from "@/data/memberFields";
import { isValidDate, todayKST } from "@/lib/meditations";
import type { FamilyMember } from "@/lib/types";

const MAX = 200;

const text = (fd: FormData, key: string, max = MAX) => String(fd.get(key) ?? "").trim().slice(0, max);
const orNull = (s: string) => (s === "" ? null : s);
const oneOf = (value: string, list: readonly string[]) => (list.includes(value) ? value : null);
const date = (fd: FormData, key: string) => {
  const v = text(fd, key, 10);
  return isValidDate(v) ? v : null;
};
const many = (fd: FormData, key: string, list: readonly string[]) =>
  [...new Set(fd.getAll(key).map(String))].filter((v) => list.includes(v));

/** 만 나이 (생년월일이 없으면 null) */
export function ageOn(birth: string, today = todayKST()): number | null {
  if (!isValidDate(birth)) return null;
  const [ty, tm, td] = today.split("-").map(Number);
  const [by, bm, bd] = birth.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--;
  return age;
}

/** 가족 사항 JSON → 검증된 배열 (최대 15명) */
export function parseFamily(raw: unknown): FamilyMember[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 15)
    .map((f) => {
      const o = (f ?? {}) as Record<string, unknown>;
      const s = (k: string, max = 60) => String(o[k] ?? "").trim().slice(0, max);
      const birth = s("birth_date", 10);
      return {
        name: s("name"),
        relation: (FAMILY_RELATIONS as readonly string[]).includes(s("relation")) ? s("relation") : "기타",
        birth_date: isValidDate(birth) ? birth : "",
        phone: s("phone", 20),
        attends: Boolean(o.attends),
      };
    })
    .filter((f) => f.name);
}

/** 교적 항목 (성도 본인이 입력하는 부분) */
export function parseRegistry(fd: FormData) {
  return {
    name: text(fd, "name", 40),
    member_no: orNull(text(fd, "member_no", 40)),
    gender: oneOf(text(fd, "gender"), GENDERS),
    birth_date: date(fd, "birth_date"),
    birth_calendar: oneOf(text(fd, "birth_calendar"), BIRTH_CALENDARS) ?? "양력",
    phone: orNull(text(fd, "phone", 20)),
    address: orNull(text(fd, "address", 300)),
    household_head: orNull(text(fd, "household_head", 40)),
    household_relation: oneOf(text(fd, "household_relation"), HOUSEHOLD_RELATIONS),
    occupation: orNull(text(fd, "occupation", 100)),
    car_number: orNull(text(fd, "car_number", 20)),
    baptism: oneOf(text(fd, "baptism"), BAPTISM) ?? orNull(text(fd, "baptism", 40)),
    baptism_date: date(fd, "baptism_date"),
    baptism_church: orNull(text(fd, "baptism_church", 100)),
    registration_type: oneOf(text(fd, "registration_type"), REGISTRATION_TYPES),
    registered_at: date(fd, "registered_at"),
    previous_church: orNull(text(fd, "previous_church", 100)),
    position: oneOf(text(fd, "position"), POSITIONS) ?? orNull(text(fd, "position", 40)),
    cell: orNull(text(fd, "cell", 40)),
    training: many(fd, "training", TRAININGS),
    ministries: many(fd, "ministries", MINISTRIES),
    prayer_request: orNull(text(fd, "prayer_request", 3000)),
    visit_requested: fd.get("visit_requested") === "on",
    family: parseFamily(fd.get("family")),
  };
}

export type RegistryInput = ReturnType<typeof parseRegistry>;

/** 필수 항목 확인 — 문제가 있으면 안내 문구, 없으면 null */
export function validateRegistry(r: RegistryInput): string | null {
  if (!r.name) return "성명을 입력해 주세요.";
  if (!r.gender) return "성별을 선택해 주세요.";
  if (!r.birth_date) return "생년월일을 입력해 주세요.";
  if (!r.phone || !/^[0-9+\-\s()]{8,20}$/.test(r.phone)) return "휴대전화 번호를 확인해 주세요.";
  if (!r.address) return "거주지 주소를 입력해 주세요.";
  if (!r.baptism) return "세례/신급 구분을 선택해 주세요.";
  if (!r.position) return "현재 직분을 선택해 주세요.";
  return null;
}

/** 가족 중 만 14세 미만이 있는지 */
export function hasMinorFamily(family: FamilyMember[]): boolean {
  return family.some((f) => {
    const age = f.birth_date ? ageOn(f.birth_date) : null;
    return age !== null && age < 14;
  });
}
