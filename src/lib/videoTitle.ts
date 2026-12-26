/**
 * 유튜브 영상 제목 → 설교 정보
 * 교회 채널 제목 형식 (두 가지):
 *   "제목" 본문 | 설교자 l 20261206 그레이스교회 주일예배
 *   20250525 그레이스교회 주일예배 | "제목" 본문 | 설교자
 */

/** sermon: 주일 설교, prayer: 기도회 (주일이 아닌 절기·특별 예배도 기도회 목록에) */
export type VideoKind = "sermon" | "prayer";
export const VIDEO_KIND_LABEL: Record<VideoKind, string> = { sermon: "주일 설교", prayer: "기도회" };

/** 유튜브 주소(또는 영상 ID)에서 영상 ID 꺼내기 — watch?v=, youtu.be/, /live/, /shorts/, /embed/ */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:[?&]v=|youtu\.be\/|\/(?:live|shorts|embed|v)\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** DB에 저장된 영상 한 편 */
export type Video = {
  video_id: string;
  kind: VideoKind;
  video_date: string; // YYYY-MM-DD
  title: string;
  scripture: string;
  preacher: string;
  service: string;
};

export const thumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export type ParsedVideoTitle = {
  /** 주일예배 → sermon, ~기도회 → prayer, 절기 예배(성탄·송구영신·고난주간…) → festival(기도회 목록으로 저장), 그 밖은 null (가져오지 않음) */
  kind: VideoKind | "festival" | null;
  date: string | null; // YYYY-MM-DD
  title: string;
  scripture: string;
  preacher: string;
  service: string; // 예: 주일예배, 저녁기도회, 수요기도회
};

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/[“”]/g, '"');

export function parseVideoTitle(raw: string): ParsedVideoTitle {
  const t = decode(raw).replace(/\s+/g, " ").trim();

  const kind: ParsedVideoTitle["kind"] = /주일\s?예배/.test(t)
    ? "sermon"
    : /기도회/.test(t)
      ? "prayer"
      : /성탄|송구\s?영신|고난\s?주간|부활절|추수\s?감사|맥추|신년\s?(예배|감사)|특별\s?예배|부흥회|종려/.test(t)
        ? "festival" // 주일이 아닌 절기·특별 예배 → 기도회 목록 (DB 가 생방송·편집본 중복 정리)
        : null;

  const dm = t.match(/(20\d{2})(\d{2})(\d{2})/);
  const date = dm ? `${dm[1]}-${dm[2]}-${dm[3]}` : null;

  const sm = t.match(/20\d{6}\s*그레이스\s?교회\s*([^|]*)/);
  const service = sm ? sm[1].replace(/\|/g, "").trim() : "";

  const segments = t.split("|").map((s) => s.trim()).filter(Boolean);
  let title = "";
  let scripture = "";
  let preacher = "";

  for (const seg of segments) {
    const q = seg.match(/^"+\s*(.+?)\s*"+\s*(.*)$/);
    if (q && !title) {
      title = q[1].trim();
      scripture = q[2].replace(/-{2,}/g, "-").replace(/ㅣ/g, " ").trim();
      continue;
    }
    if (/^20\d{6}/.test(seg)) continue; // "20250525 그레이스교회 주일예배"
    if (!preacher && title) {
      preacher = seg.replace(/\s*[lㅣ]?\s*20\d{6}.*$/, "").trim();
    }
  }
  // 앞쪽에 설교자가 오는 형식 대비
  if (!preacher) {
    const seg = segments.find((s) => !/^"/.test(s) && !/^20\d{6}/.test(s));
    if (seg) preacher = seg.replace(/\s*[lㅣ]?\s*20\d{6}.*$/, "").trim();
  }

  return {
    kind,
    date,
    title: title || t,
    scripture,
    preacher: preacher.slice(0, 40),
    service: service.slice(0, 40),
  };
}
