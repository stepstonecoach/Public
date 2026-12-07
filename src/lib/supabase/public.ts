import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, SUPABASE_KEY, SUPABASE_URL } from "./env";

/**
 * 로그인과 상관없는 공개 데이터용 클라이언트 (쿠키를 읽지 않음)
 * → 첫 화면·설교 페이지처럼 캐시해 두는 페이지에서 사용
 */
export function createPublicClient() {
  if (!isSupabaseConfigured) return null;
  return createSupabaseClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
