import { createBrowserClient } from "@supabase/ssr";
import { isSupabaseConfigured, SUPABASE_KEY, SUPABASE_URL } from "./env";

/** 브라우저(클라이언트 컴포넌트)용 Supabase 클라이언트. 설정 전이면 null */
export function createClient() {
  if (!isSupabaseConfigured) return null;
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
}
