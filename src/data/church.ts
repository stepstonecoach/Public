import { graceSections } from "./graceS";
/**
 * 교회 기본 정보 — 기존 홈페이지(ingrace.church, 2026-12-07 기준)에서 옮겨 옴.
 * "TODO" 로 표시된 값은 실제 정보로 바꿔주세요.
 */

export type WorshipService = {
  name: string; // 예: 주일 1부 예배
  day: string; // 예: 주일
  time: string; // 예: 오전 9:00
  place: string; // 예: 본당
  broadcast?: string; // 송출 여부 (예: YouTube 송출)
  replay?: string; // 다시보기 (예: 설교 업로드)
  startsOn?: string; // 아직 시작 전인 예배: 시작일(YYYY-MM-DD). 그 전까지 '○년 ○월부터' 표시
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

/**
 * 비밀번호 찾기(재설정 메일) 사용 여부
 * Supabase 메일 서버(Gmail SMTP) 설정을 마친 뒤 true 로 바꾸면 로그인 화면에 링크가 보입니다.
 */
export const passwordResetEnabled = true;

/** 표어 캘리그라피 이미지 (public/motto, 투명 배경) — 없는 해는 글자로 표시 */
export const mottoImages: Record<number, { light: string; dark: string; width: number; height: number }> = {
  2026: { light: "/motto/2026-white.png", dark: "/motto/2026-black.png", width: 1157, height: 557 },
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

export type StaffMember = { name: string; title: string; group: string };

export const church = {
  denomination: "대한예수교장로회",
  denominationShort: "합신",
  name: "그레이스교회",
  fullName: "대한예수교장로회 그레이스교회",
  nameEn: "Grace Church",
  /** 교회를 한 줄로 설명하는 문장 */
  description: "하나님을 높이고 세상을 살리는 교회",
  /** 홈 배너: 비전 문구 아래 안내 */
  heroInfo: ["인천 주안에서 함께 예배드립니다.", "주일 1부 오전 9시, 3층 샬롬홀", "주일 2부 오전 11시, 2층 그레이스홀"],
  domain: "ingrace.kr",
  phone: "032-710-2738, 2739",
  fax: "070-7589-2738",
  email: "ingracekr@gmail.com",
  postalCode: "22231",
  address: "인천광역시 미추홀구 주승로96번길 7",
  addressDetail: "주안한신휴상가 2층, 3층",
  addressJibun: "주안동 1609",
  /** 오시는 길·처음 오시는 분에 보이는 주소 한 줄과 방문 문의 전화 */
  addressFull: "인천광역시 미추홀구 주승로96번길 7, 주안한신휴상가 2·3층",
  visitPhone: "032-710-2738",
  /** 처음 오시는 분 안내 */
  welcome:
    "주일 오전 11시, 어른들은 2층 그레이스홀에서, 어린이들은 3층 주일학교 예배실에서 예배드립니다. 아기와 함께 오신 분은 2층 자모실을 이용하실 수 있습니다. 처음 오시면 2층 안내데스크에 편하게 말씀해 주세요.",
  youtubeUrl: "https://www.youtube.com/channel/UCgIzsXTpKWrWXA-N1adJe4Q",
  /** 유튜브 채널 ID (공개 정보) — 환경변수 YOUTUBE_CHANNEL_ID 가 없으면 이 값을 사용 */
  youtubeChannelId: "UCgIzsXTpKWrWXA-N1adJe4Q",
  instagramUrl: "https://www.instagram.com/ingrace.church/",
  /** 온라인 헌금 */
  offering: {
    bank: "농협",
    account: "351-1157-0300-13",
    holder: "그레이스교회",
    intro: "교회에 직접 출석하시기 어려우시거나 타지에 계신 성도님들의 편의를 위해 아래와 같이 온라인으로 헌금하실 수 있는 방법을 안내해드립니다.",
    note: "입금시 송금자명에 '이름+헌금종류'를 적어서 송금해주세요.",
    example: "(예: 홍길동주일, 홍길동십일조, 홍길동벽돌 등)",
  },

  intro: {
    headline: "하나님을 높이고 세상을 살리는 교회",
    verse: {
      title: "모든 것이 살아나리라",
      reference: "에스겔 47:9",
      lines: [
        "성전 문지방에서 흘러나오는 물이 닿는 곳마다 모든 것이 살아나게 되었습니다.",
        "물가에 심기운 나무들은 풍성한 열매를 맺었고, 잎사귀는 만국을 치료하는 약재료가 되었습니다.",
        "에스겔의 \"생수의 강\"처럼 그레이스교회의 예배의 은혜와 능력으로 세상을 살리는 생명의 강이 되기를 꿈꾸며 나아갑니다.",
      ],
    },
    paragraphs: [
      "그레이스교회는 대한예수교장로회(합신)에 속한 교회입니다. 캐나다 그레이스한인교회에서 분립 개척한 네 번째 교회로, 2016년 1월에 첫 예배를 드렸습니다. 2020년부터 인천 주안에서 예배드리고 있습니다.",
    ],
    /** 교회 연혁 (오래된 순) */
    history: [
      { date: "2016년 1월", text: "강남 ECC 어학원 강의실에서 첫 예배" },
      { date: "2016년 12월", text: "노량진 CTS 대강당에서 주일예배" },
      { date: "2017년", text: "선유도 천희빌딩 4층으로 이전" },
      { date: "2020년 9월", text: "인천 미추홀구 주안 현재 위치로 이전" },
    ],
    pastor: {
      name: "정재승",
      title: "담임목사",
      /** 인사말 — 비워 두면 표시하지 않음 */
      message: "",
    },
    staff: [
      { name: "정재승", title: "담임목사", group: "담임교역자" },
      { name: "승현수", title: "강도사", group: "교역자" },
      { name: "이승준", title: "협동목사", group: "협동목사" },
      { name: "장효현", title: "장로", group: "장로" },
    ] as readonly StaffMember[],
  },

  worship: [
    { name: "주일 1부 예배", day: "주일", time: "오전 9:00", place: "샬롬홀 (3층)" },
    { name: "주일 2부 예배", day: "주일", time: "오전 11:00", place: "그레이스홀 (2층)", broadcast: "YouTube 송출", replay: "설교 업로드" },
    { name: "주일학교 예배", day: "주일", time: "오전 11:00", place: "비젼홀 (3층)" },
    { name: "수요성경공부", day: "수요일", time: "저녁 8:00", place: "그레이스홀 (2층)", broadcast: "YouTube 송출", replay: "설교 업로드" },
    { name: "저녁기도회", day: "화·목·금", time: "저녁 8:00", place: "그레이스홀 (2층)", broadcast: "YouTube 송출", replay: "설교 업로드", note: "(2027년부터 새벽기도로 전환됩니다)" },
    { name: "중보기도회", day: "수요일", time: "오후 01:00", place: "샬롬홀 (3층)" },
  ] as readonly WorshipService[],

  /** 교통 안내 — 비워 두면 해당 항목을 표시하지 않음 */
  directions: {
    subway: [] as readonly string[],
    bus: [] as readonly string[],
    parking: "교회 주차장이 있지만 자리가 넉넉하지 않습니다. 차로 오실 때 교회 앞에서 비상깜빡이를 켜 주시면 주차팀이 안내해 드립니다.",
  },
} as const;

/**
 * 셀리더 명단 — 이분들이 가입하면 관리자 성도 목록에 '리더 예정'으로 표시됩니다.
 * 셀리더 지정은 관리자 › 성도 정보에서 '셀리더로 지정'을 체크해야 완료됩니다.
 */
export const cellLeaderNames: readonly string[] = [
  "오세훈", "김희정", "송정식", "정해영", "장충현", "전달순", "승현수", "송지후", "송승주",
];

/**
 * 소셜 로그인 — Supabase 대시보드(Authentication › Sign In / Providers)에서 켠 것만 버튼이 보입니다.
 * id: Supabase provider 이름 (네이버는 사용자 지정 OAuth 공급자 'custom:naver')
 */
export const socialProviders = [
  { id: "kakao", label: "카카오", settingsKey: "kakao" },
  { id: "custom:naver", label: "네이버", settingsKey: "custom:naver" },
  { id: "google", label: "구글", settingsKey: "google" },
] as const;

export type NavItem = { href: string; label: string; base?: string; children?: { href: string; label: string }[] };

export const navItems: NavItem[] = [
  { href: "/about", label: "교회소개" },
  { href: "/guide", label: "예배 안내" },
  { href: "/sermons", label: "설교" },
  { href: "/meditation", label: "매일묵상" },
  {
    href: "/news/bulletin/latest", // 누르면 최신 주보
    label: "교회소식",
    base: "/news",
    children: [
      { href: "/news?tab=notice", label: "공지사항" },
      { href: "/news?tab=bulletin", label: "주보" },
      { href: "/news/prayers", label: "중보기도제목" },
      { href: "/news?tab=album", label: "그레이스 사진첩" },
    ],
  },
  {
    href: "/news/grace-s",
    label: "GRACE+S",
    children: graceSections.flatMap((sec) => sec.items.map((m) => ({ href: `/news/grace-s#${m.id}`, label: m.menu }))),
  },
  {
    href: "/next-gen",
    label: "다음세대",
    children: [
      { href: "/next-gen#sunday-school", label: "주일학교" },
      { href: "/next-gen#youth", label: "학생부" },
    ],
  },
  { href: "/news/missions", label: "협력선교사" },
  { href: "/location", label: "오시는길" },
];
