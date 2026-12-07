import { socialProviders } from "@/data/church";
import { isSupabaseConfigured, SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

export type SocialProvider = (typeof socialProviders)[number];

/**
 * Supabase 에서 켜 둔 소셜 로그인만 골라 냄 (공개 설정 주소 /auth/v1/settings, 10분 캐시)
 * 설정을 읽지 못하면 버튼을 숨김 → 켜지 않은 버튼을 눌러 오류가 나는 일을 막음
 */
export async function getEnabledProviders(): Promise<SocialProvider[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_KEY },
      next: { revalidate: 600 },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { external?: Record<string, boolean> };
    const ext = json.external ?? {};
    return socialProviders.filter((p) => ext[p.settingsKey] === true);
  } catch {
    return [];
  }
}
