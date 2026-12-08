import { createClient } from "@/lib/supabase/server";
import { SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/env";
import type { PhotoAlbum } from "@/lib/types";

export const ALBUM_PAGE_SIZE = 12;

const publicUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/albums/${path.split("/").map(encodeURIComponent).join("/")}`;

/** 사진 경로 → 보여 줄 주소 (새가족 사진은 1시간짜리 서명 주소) */
async function urlsFor(supabase: Awaited<ReturnType<typeof createClient>>, membersOnly: boolean, paths: string[]) {
  if (!paths.length) return new Map<string, string>();
  if (!membersOnly) return new Map(paths.map((p) => [p, publicUrl(p)]));
  const { data } = await supabase.storage.from("albums-private").createSignedUrls(paths, 3600);
  return new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl]));
}

export type AlbumCard = { id: string; title: string; album_date: string; count: number; cover: string | null; members_only: boolean };

/** 사진첩 목록 — 최신순, 12개씩 (새가족 사진은 승인 성도에게만 보임: RLS) */
export async function getAlbums(page = 1): Promise<{ items: AlbumCard[]; total: number }> {
  if (!isSupabaseConfigured) return { items: [], total: 0 };
  const supabase = await createClient();
  const from = (page - 1) * ALBUM_PAGE_SIZE;
  const { data, count } = await supabase
    .from("photo_albums")
    .select("id, title, album_date, members_only, photos, thumb_path, old_num", { count: "exact" })
    .order("album_date", { ascending: false })
    .order("old_num", { ascending: false, nullsFirst: true })
    .order("created_at", { ascending: false })
    .range(from, from + ALBUM_PAGE_SIZE - 1);
  const rows = (data ?? []) as PhotoAlbum[];
  const cover = (a: PhotoAlbum) => a.thumb_path ?? a.photos[0]?.path ?? null;
  const pub = await urlsFor(supabase, false, rows.filter((a) => !a.members_only).map(cover).filter(Boolean) as string[]);
  const priv = await urlsFor(supabase, true, rows.filter((a) => a.members_only).map(cover).filter(Boolean) as string[]);
  return {
    items: rows.map((a) => {
      const c = cover(a);
      return {
        id: a.id,
        title: a.title,
        album_date: a.album_date,
        count: a.photos.length,
        members_only: a.members_only,
        cover: c ? ((a.members_only ? priv : pub).get(c) ?? null) : null,
      };
    }),
    total: count ?? 0,
  };
}

export async function getAlbum(id: string) {
  if (!isSupabaseConfigured || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("photo_albums").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const a = data as PhotoAlbum;
  const urls = await urlsFor(supabase, a.members_only, a.photos.map((p) => p.path));
  return { ...a, urls: a.photos.map((p) => urls.get(p.path)).filter(Boolean) as string[] };
}
