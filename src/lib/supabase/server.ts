import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured, SUPABASE_KEY, SUPABASE_NOT_CONFIGURED, SUPABASE_URL } from "./env";

/** 서버 컴포넌트·서버 액션·라우트 핸들러용 Supabase 클라이언트 */
export async function createClient() {
  if (!isSupabaseConfigured) throw new Error(SUPABASE_NOT_CONFIGURED);
  const cookieStore = await cookies();
  return createServerClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // 서버 컴포넌트에서는 쿠키를 쓸 수 없음 — proxy.ts 가 세션을 갱신하므로 무시
          }
        },
      },
    },
  );
}
