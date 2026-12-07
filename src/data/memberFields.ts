/**
 * 온라인 교적카드(성도 등록)와 관리자 화면에서 쓰는 선택 항목.
 * 교회 실정에 맞게 목록만 바꾸면 등록 양식·검색 필터·엑셀에 모두 반영됩니다.
 */
export const GENDERS = ["남", "여"] as const;
export const BIRTH_CALENDARS = ["양력", "음력"] as const;

export const HOUSEHOLD_RELATIONS = ["본인(세대주)", "배우자", "자녀", "부모", "형제자매", "기타"] as const;

/** 세례 / 신급 구분 */
export const BAPTISM = ["세례 (성인세례)", "유아세례", "입교", "학습", "미세례 (해당 없음)"] as const;

/** 등록 구분 */
export const REGISTRATION_TYPES = ["새가족 (처음 등록)", "기존교인 (교적 재정비)", "이명 (타 교회에서 전입)", "재등록"] as const;

/** 현재 직분 */
export const POSITIONS = ["성도", "서리집사", "안수집사", "권사", "장로", "전도사", "강도사", "목사", "기타"] as const;

/** 소속기관 (셀처치·부서) — 교회의 실제 셀·부서 이름으로 바꿔 주세요 */
export const CELLS: readonly string[] = ["실로암", "배정 희망 (미정)"];

/** 양육 이수 과정 */
export const TRAININGS = ["새가족성경공부", "성경맥잡기", "일대일 제자훈련", "셀리더교육", "전도훈련", "교사강습"] as const;

/** 현재 또는 희망 봉사부서 */
export const MINISTRIES = [
  "찬양대/찬양팀",
  "주일학교 교사",
  "안내/새가족팀",
  "방송/미디어팀",
  "주방/친교봉사",
  "중보/전도팀",
  "선교/구제팀",
  "차량/주차봉사",
  "행정/재정",
] as const;

/** 가족 관계 */
export const FAMILY_RELATIONS = ["배우자", "자녀", "부모", "형제자매", "기타"] as const;

/** 교구/구역 — 관리자 화면에서만 사용 */
export const DISTRICTS: readonly string[] = ["1교구", "2교구", "3교구", "청년부", "기타"];

export const STATUS_LABEL = {
  pending: "승인 대기",
  approved: "승인",
  rejected: "반려",
} as const;

/** 교회 등록 단계 — 온라인 등록(임시) → 새가족반 교육 → 수료 후 정식 등록 */
export const STAGE_LABEL = {
  temporary: "임시 등록",
  education: "새가족 교육 중",
  regular: "정식 등록",
} as const;

export const ROLE_LABEL = {
  member: "성도",
  admin: "관리자",
} as const;

/**
 * 개인정보 수집·이용 동의 안내 — 실제로 적용된 보호 조치만 적습니다.
 * 기능을 추가하면(예: 열람 기록 보관) 이 문구도 함께 고치세요.
 */
export const PRIVACY_ITEMS: { title: string; body: string }[] = [
  {
    title: "수집·이용 목적",
    body: "교적부 작성·관리, 목회 및 심방, 교회 소식 안내, 부서 배치 및 봉사 지원",
  },
  {
    title: "수집 항목",
    body: "[필수] 성명, 성별, 생년월일, 휴대전화, 주소, 세례/신급 구분, 직분, 로그인용 이메일 / [선택] 사진, 교인번호, 직업, 차량번호, 세대주, 신앙 이력, 양육·봉사, 가족사항, 기도제목",
  },
  {
    title: "안전성 확보 조치",
    body: "로그인한 본인과 교회 관리자만 열람할 수 있도록 접근 권한을 제한하고, 모든 전송 구간을 암호화(HTTPS)하며, 외부 제3자에게 제공하지 않습니다. 주민등록번호 등 고유식별정보는 수집하지 않습니다.",
  },
  {
    title: "보유 및 이용 기간",
    body: "본 교회 교적 유지 기간 (이명·제적 또는 본인의 삭제 요청 시 지체 없이 삭제)",
  },
  {
    title: "동의 거부 권리",
    body: "동의를 거부할 권리가 있으나, 필수 항목에 동의하지 않으면 교적 등록 및 목회 행정 지원이 제한될 수 있습니다.",
  },
];
