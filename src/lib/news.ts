import { SUPABASE_URL } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { Bulletin, Notice } from "@/lib/types";

export const NEWS_PAGE_SIZE = 10;
/** 주보는 갤러리(카드)로 12개씩 */
export const BULLETIN_PAGE_SIZE = 12;

/** 공지 목록 (고정 먼저, 최신순) */
export async function getNotices(page = 1) {
  const supabase = createPublicClient();
  if (!supabase) return { items: [] as Notice[], total: 0 };
  const from = (page - 1) * NEWS_PAGE_SIZE;
  const { data, count } = await supabase
    .from("notices")
    .select("*", { count: "exact" })
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, from + NEWS_PAGE_SIZE - 1);
  return { items: (data ?? []) as Notice[], total: count ?? 0 };
}

export async function getNotice(id: string) {
  const supabase = createPublicClient();
  if (!supabase || !isUuid(id)) return null;
  const { data } = await supabase.from("notices").select("*").eq("id", id).maybeSingle();
  return data as Notice | null;
}

/** 주보 목록 (최신 주일부터) */
export async function getBulletins(page = 1) {
  const supabase = createPublicClient();
  if (!supabase) return { items: [] as Bulletin[], total: 0 };
  const from = (page - 1) * BULLETIN_PAGE_SIZE;
  const { data, count } = await supabase
    .from("bulletins")
    .select("*", { count: "exact" })
    .order("bulletin_date", { ascending: false })
    .range(from, from + BULLETIN_PAGE_SIZE - 1);
  return { items: (data ?? []) as Bulletin[], total: count ?? 0 };
}

export async function getBulletin(id: string) {
  const supabase = createPublicClient();
  if (!supabase || !isUuid(id)) return null;
  const { data } = await supabase.from("bulletins").select("*").eq("id", id).maybeSingle();
  return data as Bulletin | null;
}

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

/** 주보 파일 공개 주소 */
export const bulletinFileUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/bulletins/${path.split("/").map(encodeURIComponent).join("/")}`;
