/**
 * Supabase 환경변수가 설정되었는지 확인.
 * 설정 전에도 교회소개·예배안내·설교 같은 공개 페이지는 정상으로 열리게 하기 위함.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const SUPABASE_NOT_CONFIGURED =
  "회원 기능이 아직 설정되지 않았습니다. 관리자는 Vercel 환경변수에 NEXT_PUBLIC_SUPABASE_URL 과 NEXT_PUBLIC_SUPABASE_KEY 를 등록해 주세요.";
