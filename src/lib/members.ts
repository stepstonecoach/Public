/**
 * 관리자 성도 검색 조건 — 목록 화면과 엑셀 다운로드가 같은 조건을 씁니다.
 */
import { todayKST } from "@/lib/meditations";
import type { Profile } from "@/lib/types";
import { STAGE_LABEL } from "@/data/memberFields";

export type MemberFilters = {
  q?: string; // 이름·휴대폰·이메일·주소·가족 검색
  status?: string;
  stage?: string; // 등록 단계
  cell?: string; // 소속 셀 ("none" = 미배정)
  role?: string;
  district?: string;
  position?: string;
  baptism?: string;
  gender?: string;
  birthMonth?: string; // 1~12 (생일자)
  ageMin?: string;
  ageMax?: string;
  regFrom?: string; // 교회 등록일 범위
  regTo?: string;
  sort?: string; // name | created_desc | registered_desc | birth
};

export const FILTER_KEYS: (keyof MemberFilters)[] = [
  "q", "status", "stage", "cell", "role", "district", "position", "baptism", "gender",
  "birthMonth", "ageMin", "ageMax", "regFrom", "regTo", "sort",
];

type SP = Record<string, string | string[] | undefined>;

export function parseMemberFilters(sp: SP): MemberFilters {
  const f: MemberFilters = {};
  for (const key of FILTER_KEYS) {
    const raw = sp[key];
    const v = (Array.isArray(raw) ? raw[0] : raw)?.trim();
    if (v) f[key] = v;
  }
  return f;
}

export function filtersToQuery(f: MemberFilters, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) if (f[key]) params.set(key, f[key]!);
  for (const [k, v] of Object.entries(extra)) params.set(k, v);
  return params.toString();
}

/** n년 전 오늘 (YYYY-MM-DD) */
function yearsAgo(n: number): string {
  const [y, m, d] = todayKST().split("-");
  return `${Number(y) - n}-${m}-${d}`;
}

const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

/**
 * Supabase 쿼리에 검색 조건 적용
 * (supabase-js 쿼리 빌더 타입이 복잡해 any 로 받습니다)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyMemberFilters(query: any, f: MemberFilters): any {
  let q = query;
  if (f.q) {
    // PostgREST or() 구문을 깨뜨리는 문자 제거
    // 띄어 쓴 단어가 여러 개면 각 단어가 이름·연락처·주소 등 어느 칸에든 들어 있어야 검색됨
    const words = f.q.replace(/[,()*%\\.:"']/g, " ").split(/\s+/).filter(Boolean).slice(0, 5);
    for (const word of words) {
      q = q.or(
        ["name", "phone", "email", "address", "family_note", "memo"]
          .map((col) => `${col}.ilike.%${word}%`)
          .join(","),
      );
    }
  }
  if (f.status) q = q.eq("status", f.status);
  if (f.stage) q = q.eq("registration_stage", f.stage);
  if (f.cell === "none") q = q.is("cell", null);
  else if (f.cell) q = q.eq("cell", f.cell);
  if (f.role) q = q.eq("role", f.role);
  if (f.district) q = q.eq("district", f.district);
  if (f.position) q = q.eq("position", f.position);
  if (f.baptism) q = q.eq("baptism", f.baptism);
  if (f.gender) q = q.eq("gender", f.gender);
  if (f.birthMonth && /^\d{1,2}$/.test(f.birthMonth)) q = q.eq("birth_month", Number(f.birthMonth));

  // 나이: 만 나이 기준
  const ageMin = Number(f.ageMin);
  const ageMax = Number(f.ageMax);
  if (f.ageMin && Number.isFinite(ageMin)) q = q.lte("birth_date", yearsAgo(ageMin));
  if (f.ageMax && Number.isFinite(ageMax)) q = q.gt("birth_date", yearsAgo(ageMax + 1));

  if (isDate(f.regFrom)) q = q.gte("registered_at", f.regFrom);
  if (isDate(f.regTo)) q = q.lte("registered_at", f.regTo);

  switch (f.sort) {
    case "created_desc":
      q = q.order("created_at", { ascending: false });
      break;
    case "registered_desc":
      q = q.order("registered_at", { ascending: false, nullsFirst: false });
      break;
    case "birth":
      q = q.order("birth_month", { ascending: true, nullsFirst: false }).order("birth_date", { ascending: true });
      break;
    default:
      q = q.order("name", { ascending: true });
  }
  return q;
}

/** 만 나이 */
export function ageOf(birth: string | null): number | null {
  if (!birth) return null;
  const [ty, tm, td] = todayKST().split("-").map(Number);
  const [by, bm, bd] = birth.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--;
  return age;
}

/** 엑셀 열 정의 */
export const EXPORT_COLUMNS: { header: string; width: number; value: (p: Profile) => string | number | null }[] = [
  { header: "이름", width: 12, value: (p) => p.name },
  { header: "휴대폰", width: 15, value: (p) => p.phone },
  { header: "이메일", width: 26, value: (p) => p.email },
  { header: "생년월일", width: 12, value: (p) => p.birth_date },
  { header: "나이", width: 6, value: (p) => ageOf(p.birth_date) },
  { header: "성별", width: 6, value: (p) => p.gender },
  { header: "주소", width: 40, value: (p) => p.address },
  { header: "교구/구역", width: 12, value: (p) => p.district },
  { header: "직분", width: 10, value: (p) => p.position },
  { header: "신급", width: 10, value: (p) => p.baptism },
  { header: "교회 등록일", width: 12, value: (p) => p.registered_at },
  { header: "가족 관계", width: 30, value: (p) => p.family_note },
  { header: "등록 단계", width: 14, value: (p) => STAGE_LABEL[p.registration_stage] },
  { header: "소속 셀", width: 12, value: (p) => p.cell },
  { header: "사이트 승인", width: 10, value: (p) => ({ pending: "승인 대기", approved: "승인", rejected: "반려" })[p.status] },
  { header: "권한", width: 8, value: (p) => (p.role === "admin" ? "관리자" : "성도") },
  { header: "관리자 메모", width: 30, value: (p) => p.memo },
  { header: "가입일", width: 12, value: (p) => p.created_at.slice(0, 10) },
];
