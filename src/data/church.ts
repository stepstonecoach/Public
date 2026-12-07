/**
 * 교회 기본 정보 — 기존 홈페이지(ingrace.church)에서 옮겨올 내용.
 * "TODO" 로 표시된 값은 실제 정보로 바꿔주세요.
 */

export type WorshipService = {
  name: string; // 예: 주일 1부 예배
  day: string; // 예: 주일
  time: string; // 예: 오전 9:00
  place: string; // 예: 본당
  note?: string;
};

/**
 * 연도별 교회 표어 — 새해 표어가 정해지면 한 줄 추가하세요.
 * 사이트는 한국시간 기준 올해 표어를 자동으로 보여 줍니다 (해가 바뀌면 1시간 안에 반영).
 */
export const yearlyMottos: Record<number, string> = {
  2026: "교회여 일어나라",
  2027: "영으로 진리로 예배하라",
};

/** 올해 표어 (올해 것이 없으면 가장 최근 연도의 표어) */
export function currentMotto(now = new Date()): { year: number; text: string } | null {
  const year = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric" }).format(now));
  const years = Object.keys(yearlyMottos)
    .map(Number)
    .filter((y) => y <= year)
    .sort((a, b) => b - a);
  const y = years[0];
  return y ? { year: y, text: yearlyMottos[y] } : null;
}

export const church = {
  denomination: "대한예수교장로회",
  name: "그레이스교회",
  fullName: "대한예수교장로회 그레이스교회",
  nameEn: "Grace Church",
  /** 교회를 한 줄로 설명하는 문장 */
  description: "하나님을 높이고 세상을 살리는 교회",
  domain: "TODO 새 도메인",
  phone: "TODO 02-000-0000",
  email: "TODO@example.com",
  address: "TODO 도로명 주소",
  addressDetail: "TODO 건물명/층",
  youtubeUrl: "https://www.youtube.com/@TODO",
  /** 성서유니온 매일성경 오늘의 본문 (읽기표 참고용 링크) — 주소가 맞는지 확인하세요 */
  suTodayUrl: "https://sum.su.or.kr:8888/bible/today",

  intro: {
    headline: "하나님을 높이고 세상을 살리는 교회",
    paragraphs: [
      "TODO 교회 소개 첫 문단 — 기존 홈페이지의 교회소개 내용을 옮겨주세요.",
      "TODO 교회 소개 둘째 문단.",
    ],
    pastor: {
      name: "TODO 담임목사 이름",
      title: "담임목사",
      message: "TODO 담임목사 인사말",
    },
    vision: ["TODO 비전 1", "TODO 비전 2", "TODO 비전 3"],
  },

  worship: [
    { name: "주일 1부 예배", day: "주일", time: "TODO", place: "TODO" },
    { name: "주일 2부 예배", day: "주일", time: "TODO", place: "TODO" },
    { name: "수요 예배", day: "수요일", time: "TODO", place: "TODO" },
    { name: "금요 기도회", day: "금요일", time: "TODO", place: "TODO" },
    { name: "새벽 기도회", day: "화~토", time: "TODO", place: "TODO" },
  ] as readonly WorshipService[],

  directions: {
    subway: ["TODO 지하철 노선/역/출구 안내"],
    bus: ["TODO 버스 번호/정류장 안내"],
    parking: "TODO 주차 안내",
  },
} as const;

export const navItems = [
  { href: "/about", label: "교회소개" },
  { href: "/worship", label: "예배안내" },
  { href: "/sermons", label: "설교" },
  { href: "/meditation", label: "매일묵상" },
  { href: "/location", label: "오시는길" },
] as const;
