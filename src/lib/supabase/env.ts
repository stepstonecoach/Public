/**
 * Supabase 환경변수가 설정되었는지 확인.
 * 설정 전에도 교회소개·예배안내·설교 같은 공개 페이지는 정상으로 열리게 하기 위함.
 *
 * 키 이름은 아래 중 무엇이든 인식합니다 (Vercel–Supabase 연동이 자동으로 넣는 이름 포함).
 *   NEXT_PUBLIC_SUPABASE_KEY / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY
 * ※ Next.js 는 NEXT_PUBLIC_ 값을 빌드할 때 코드에 넣으므로 process.env.이름 을 그대로 적어야 합니다.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const SUPABASE_NOT_CONFIGURED =
  "회원 기능이 아직 설정되지 않았습니다. 관리자는 Vercel 환경변수에 NEXT_PUBLIC_SUPABASE_URL 과 NEXT_PUBLIC_SUPABASE_KEY 를 등록해 주세요.";
