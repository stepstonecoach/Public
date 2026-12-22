export type MemberStatus = "pending" | "approved" | "rejected";
export type MemberRole = "member" | "admin";
export type RegistrationStage = "temporary" | "education" | "regular";

/** 가족 사항 한 사람 */
export type FamilyMember = {
  name: string;
  relation: string;
  birth_date: string; // YYYY-MM-DD 또는 ""
  phone: string;
  attends: boolean; // 본 교회 출석
};

export type Profile = {
  id: string;
  email: string | null;
  name: string;
  phone: string | null;
  birth_date: string | null;
  birth_month: number | null;
  gender: "남" | "여" | null;
  address: string | null;
  district: string | null;
  position: string | null;
  baptism: string | null;
  registered_at: string | null;
  family_note: string | null;
  memo: string | null;
  status: MemberStatus;
  registration_stage: RegistrationStage;
  cell: string | null;
  // 온라인 교적카드 항목
  member_no: string | null;
  photo_path: string | null;
  birth_calendar: "양력" | "음력" | null;
  household_head: string | null;
  household_relation: string | null;
  occupation: string | null;
  car_number: string | null;
  baptism_date: string | null;
  baptism_church: string | null;
  registration_type: string | null;
  previous_church: string | null;
  training: string[];
  ministries: string[];
  prayer_request: string | null;
  visit_requested: boolean;
  family: FamilyMember[];
  consent_minor: boolean;
  consent_directory: boolean;
  role: MemberRole;
  is_cell_leader: boolean;
  privacy_agreed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DailyReading = {
  reading_date: string;
  reference: string;
  title: string | null;
  scripture: string | null;
  updated_at: string;
};

export type Commentary = {
  reading_date: string;
  body: string;
  updated_at: string;
};

export type Meditation = {
  id: string;
  user_id: string;
  meditation_date: string; // YYYY-MM-DD
  passage_title: string;
  content: string;
  prayer: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

/** 서버 액션 결과 */
export type ActionState = { ok: boolean; message: string } | null;

/** 주간 셀보고서 */
export type MeetingType = "offline" | "online" | "skip";
export type CareRequest = "none" | "call" | "visit";
export type CellAttendee = { name: string; attended: boolean };
export type CellProspect = { member: string; name: string; relation?: string; address?: string; phone?: string; note: string };

export type CellReport = {
  id: string;
  author_id: string;
  cell: string;
  reporter_name: string;
  meeting_type: MeetingType;
  meeting_date: string; // YYYY-MM-DD
  start_time: string | null; // HH:MM:SS
  end_time: string | null;
  attendees: CellAttendee[];
  extra_count: number;
  youth_count: number;
  newcomer_count: number;
  total_count: number;
  word_life: string | null;
  cell_prayer: string | null;
  church_prayer: string | null;
  mission: string | null; // 보고서를 낸 때의 협력선교지
  mission_prayer: string | null;
  prospects: CellProspect[];
  care_request: CareRequest;
  care_note: string | null;
  rest_note?: string | null;
  created_at: string;
  updated_at: string;
};

/** 공개 묵상 (은혜 나눔) */
export type SharedMeditation = {
  id: string;
  meditation_date: string;
  passage_title: string;
  content: string;
  prayer: string | null;
  author_name: string;
  created_at: string;
  total: number;
  comment_count: number;
  mine: boolean;
};

export type MeditationComment = {
  id: string;
  meditation_id: string;
  body: string;
  author_name: string;
  created_at: string;
  can_delete: boolean;
};

/** 소식 */
export type PopupRepeat = "daily" | "weekly" | "monthly" | "custom";
export type Notice = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  popup: boolean;
  popup_until: string | null;
  popup_start: string | null;
  popup_repeat: PopupRepeat;
  popup_weekdays: number[];
  popup_monthdays: number[];
  popup_dates: string[];
  created_at: string;
  updated_at: string;
};
export type BulletinFile = { path: string; name: string; type: string };
export type Bulletin = {
  id: string;
  bulletin_date: string;
  title: string;
  body: string | null;
  files: BulletinFile[];
  /** 목록용 미리보기 (없으면 첫 이미지) */
  thumb_path: string | null;
  created_at: string;
};

/** 그레이스 달력 */
export type CalendarEvent = { id: string; event_date: string; title: string; sort_order: number; start_time: string | null; place: string | null };
export type SundayDuty = { duty_date: string; prayer_leader: string | null; servers: string | null };

/** 협력선교지 (기도제목은 관리자가 업데이트) */
export type Mission = { id: string; name: string; sort_order: number; prayer: string; prayer_updated_at: string | null; photo_path?: string | null; intro?: string };

/** 그레이스 사진첩 */
export type PhotoAlbum = {
  id: string;
  album_date: string;
  title: string;
  members_only: boolean;
  photos: { path: string }[];
  thumb_path: string | null;
  source: string | null;
  old_num: number | null;
  created_at: string;
};
