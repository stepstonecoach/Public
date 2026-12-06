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

export const church = {
  name: "TODO 교회 이름",
  nameEn: "TODO Church Name",
  slogan: "TODO 교회 표어",
  domain: "TODO 새 도메인",
  phone: "TODO 02-000-0000",
  email: "TODO@example.com",
  address: "TODO 도로명 주소",
  addressDetail: "TODO 건물명/층",
  youtubeUrl: "https://www.youtube.com/@TODO",
  /** 성서유니온 매일성경 오늘의 본문 (읽기표 참고용 링크) — 주소가 맞는지 확인하세요 */
  suTodayUrl: "https://sum.su.or.kr:8888/bible/today",

  intro: {
    headline: "TODO 환영 문구",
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
