/**
 * 설교·기도회 영상
 * - 목록은 DB(videos)에서 읽음
 * - 새 영상은 유튜브 RSS(API 키 필요 없음)에서 30분마다 가져옴 → syncVideos()
 *   · 주일 설교: 채널 '동영상' 탭 (재생목록 UULF…) 중 제목에 '주일예배'
 *   · 기도회: '라이브' 탭 (UULV…)과 '동영상' 탭 중 제목에 '기도회'
 *   · 주일이 아닌 절기·특별 예배(성탄·송구영신·고난주간·부활절·추수감사 등)는 기도회 목록에 (그 밖은 관리자가 주소로 직접 추가)
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { church } from "@/data/church";
import { createPublicClient } from "@/lib/supabase/public";
import { parseVideoTitle, type Video, type VideoKind } from "@/lib/videoTitle";

export type { Video } from "@/lib/videoTitle";
export { thumbnailUrl, watchUrl } from "@/lib/videoTitle";

const COLUMNS = "video_id, kind, video_date, title, scripture, preacher, service";

/** 종류별 전체 목록 (최신순) */
export async function getVideos(kind: VideoKind, limit = 1000): Promise<Video[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("videos")
    .select(COLUMNS)
    .eq("kind", kind)
    .order("video_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[videos] 목록을 읽지 못했습니다.", error.message);
    return [];
  }
  return (data ?? []) as Video[];
}


/* ---------------- 자동 동기화 ---------------- */

type FeedEntry = { id: string; title: string; published: string };

const decodeXml = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

async function readFeed(playlistId: string): Promise<FeedEntry[]> {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`유튜브 RSS 오류 ${res.status} (${playlistId})`);
  const xml = await res.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? "",
    title: decodeXml(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
    published: e.match(/<published>([^<]+)<\/published>/)?.[1] ?? "",
  }));
}

const kstDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));

/**
 * 유튜브 RSS에서 최신 영상을 읽어 DB에 없는 것만 넣음
 * @param supabase 관리자 세션 클라이언트(관리자 버튼) 또는 공개 클라이언트(예약 실행)
 * @param token 예약 실행용 동기화 토큰 (관리자 버튼이면 빈 값)
 */
export async function syncVideos(supabase: SupabaseClient, token: string) {
  const channel = church.youtubeChannelId.replace(/^UC/, "");
  const [uploads, lives] = await Promise.all([readFeed(`UULF${channel}`), readFeed(`UULV${channel}`)]);

  const rows: (Omit<Video, "kind"> & { kind: VideoKind | "festival"; source: string })[] = [];
  const take = (entries: FeedEntry[], allow: (VideoKind | "festival")[], source: string) => {
    for (const e of entries) {
      if (!e.id) continue;
      const p = parseVideoTitle(e.title);
      if (!p.kind || !allow.includes(p.kind)) continue;
      rows.push({
        video_id: e.id,
        kind: p.kind,
        video_date: p.date ?? kstDate(e.published),
        title: p.title,
        scripture: p.scripture,
        preacher: p.preacher,
        service: p.service,
        source,
      });
    }
  };
  // 주일 설교는 편집본(동영상 탭)이 기본. 생방송은 편집본이 올라오기 전까지만 보임 (DB 함수가 처리)
  take(uploads, ["sermon", "prayer", "festival"], "upload");
  take(lives, ["sermon", "prayer", "festival"], "live");

  const { data, error } = await supabase.rpc("ingest_videos", { p_token: token, p_rows: rows });
  if (error) throw new Error(error.code === "42501" ? "권한이 없습니다." : error.message);
  return { checked: rows.length, added: Number(data ?? 0) };
}

/** 예약 실행용: 쿠키 없는 공개 클라이언트로 동기화 */
export async function syncVideosWithToken(token: string) {
  const supabase = createPublicClient();
  if (!supabase) throw new Error("Supabase 설정이 없습니다.");
  return syncVideos(supabase, token);
}
