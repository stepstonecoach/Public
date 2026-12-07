/**
 * 유튜브 설교 목록
 * - 2025년 1월 1일(한국시간) 이후 공개된 영상만
 * - 유튜브 게시일 기준 최신순 정렬
 * - 1시간마다 자동 갱신 (새 설교를 올리면 최대 1시간 안에 사이트에 반영)
 */

import { church } from "@/data/church";

const API = "https://www.googleapis.com/youtube/v3";
const REVALIDATE_SECONDS = 60 * 60;

export const SERMON_START_DATE = "2025-01-01T00:00:00+09:00";

export type Sermon = {
  id: string;
  title: string;
  publishedAt: string; // ISO (UTC)
  thumbnail: string;
  url: string;
};

type Thumb = { url: string; width?: number; height?: number };

type PlaylistItem = {
  snippet: {
    title: string;
    thumbnails?: Partial<Record<"default" | "medium" | "high" | "standard" | "maxres", Thumb>>;
  };
  contentDetails: {
    videoId: string;
    videoPublishedAt?: string; // 비공개/삭제 영상은 없음
  };
};

type PlaylistResponse = {
  items?: PlaylistItem[];
  nextPageToken?: string;
};

function resolvePlaylistId(): string | null {
  const playlist = process.env.YOUTUBE_PLAYLIST_ID?.trim();
  if (playlist) return playlist;
  const channel = process.env.YOUTUBE_CHANNEL_ID?.trim() || church.youtubeChannelId;
  // 채널 ID "UCxxxx" → 업로드 재생목록 ID "UUxxxx"
  if (channel?.startsWith("UC")) return `UU${channel.slice(2)}`;
  return null;
}

export async function getSermons(): Promise<Sermon[]> {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  const playlistId = resolvePlaylistId();
  if (!key || !playlistId) {
    console.warn("[youtube] YOUTUBE_API_KEY가 설정되지 않았습니다.");
    return [];
  }

  const since = new Date(SERMON_START_DATE).getTime();
  const sermons: Sermon[] = [];
  let pageToken: string | undefined;

  try {
    do {
      const params = new URLSearchParams({
        part: "snippet,contentDetails",
        playlistId,
        maxResults: "50",
        key,
      });
      if (pageToken) params.set("pageToken", pageToken);

      const res = await fetch(`${API}/playlistItems?${params}`, {
        next: { revalidate: REVALIDATE_SECONDS },
      });
      if (!res.ok) {
        console.error(`[youtube] API 오류 ${res.status}: ${await res.text()}`);
        break;
      }

      const data = (await res.json()) as PlaylistResponse;
      const items = data.items ?? [];
      let olderThanStart = 0;

      for (const item of items) {
        const publishedAt = item.contentDetails.videoPublishedAt;
        if (!publishedAt) continue;
        if (new Date(publishedAt).getTime() < since) {
          olderThanStart++;
          continue;
        }
        const t = item.snippet.thumbnails;
        const videoId = item.contentDetails.videoId;
        sermons.push({
          id: videoId,
          title: item.snippet.title,
          publishedAt,
          thumbnail:
            t?.maxres?.url ?? t?.standard?.url ?? t?.high?.url ?? t?.medium?.url ??
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${videoId}`,
        });
      }

      // 업로드 목록은 최신순이므로, 한 페이지가 전부 2025년 이전이면 더 볼 필요 없음
      if (items.length > 0 && olderThanStart === items.length) break;
      pageToken = data.nextPageToken;
    } while (pageToken);
  } catch (err) {
    console.error("[youtube] 목록을 가져오지 못했습니다.", err);
  }

  return sermons.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
}

/** 월별로 묶기 (입력이 최신순이면 결과도 최신 월부터) */
export function groupByMonth<T extends { publishedAt: string }>(
  list: T[],
  label: (iso: string) => string,
): { month: string; items: T[] }[] {
  const groups: { month: string; items: T[] }[] = [];
  for (const item of list) {
    const month = label(item.publishedAt);
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.items.push(item);
    else groups.push({ month, items: [item] });
  }
  return groups;
}
