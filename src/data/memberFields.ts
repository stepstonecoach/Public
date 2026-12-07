/**
 * 회원가입/관리자 화면에서 쓰는 선택 항목.
 * 교회 실정에 맞게 목록만 바꾸면 가입 양식·검색 필터·엑셀에 모두 반영됩니다.
 */
export const POSITIONS = ["성도", "집사", "안수집사", "권사", "장로", "전도사", "목사", "기타"] as const;
export const BAPTISM = ["없음", "학습", "세례", "유아세례", "입교"] as const;
export const GENDERS = ["남", "여"] as const;
/** 교구/구역 — 자유 입력도 가능하지만 목록이 있으면 선택형으로 표시 */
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

/** 소속 셀 기본 목록 (관리자 화면의 선택지). 목록에 없는 셀도 직접 입력할 수 있습니다. */
export const CELLS: readonly string[] = [];

export const ROLE_LABEL = {
  member: "성도",
  admin: "관리자",
} as const;

/** 개인정보 수집·이용 동의 문구 — 교회 개인정보 처리방침에 맞게 수정하세요 */
export const PRIVACY_TEXT = `[개인정보 수집·이용 동의]
1. 수집 항목: 이름, 이메일, 휴대폰, 생년월일, 성별, 주소, 교구/구역, 직분, 신급, 등록일, 가족관계
2. 이용 목적: 교인 확인 및 등록 관리, 교회 소식 안내, 매일묵상 서비스 제공
3. 보유 기간: 회원 탈퇴 시까지 (탈퇴 요청 시 지체 없이 파기)
4. 동의를 거부할 수 있으나, 거부 시 회원 서비스 이용이 제한됩니다.`;
