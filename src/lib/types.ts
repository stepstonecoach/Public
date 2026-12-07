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
