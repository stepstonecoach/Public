import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";

/**
 * 기존 홈페이지(ingrace.church) 사진 갤러리 → 새 홈페이지 '그레이스 사진첩' (관리자 전용, 한 번 쓰는 도구)
 *  POST { action: "list", page }                  → 목록 [{num, title, posted}]
 *  POST { action: "import", num, title, posted }  → 사진을 줄여 저장하고 앨범으로 등록 (동영상은 건너뜀)
 *  POST { action: "prepare-private", items: [{num, title, posted, count}] }
 *       → 새가족 갤러리(로그인 회원 전용이라 서버가 직접 못 읽음): 앨범을 만들고 사진마다 1회용 업로드 주소를 돌려줌.
 *         기존 홈페이지에 로그인한 브라우저가 사진을 받아 줄인 뒤 그 주소로 올림 (albums-private, 승인 성도만)
 * 이미 옮긴 글(같은 게시판·글번호)은 건너뜀 — 여러 번 실행해도 안전
 */
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const OLD = "http://www.ingrace.church";
const BOARD = "www29"; // 사진 갤러리 (공개)
const PRIVATE_BOARD = "www28"; // 새가족 갤러리 (기존 홈페이지 로그인 회원 전용)

async function oldHtml(path: string) {
  const r = await fetch(`${OLD}${path}`, { cache: "no-store", headers: { "User-Agent": "Mozilla/5.0 (church-web migration)" } });
  if (!r.ok) throw new Error(`기존 홈페이지 응답 ${r.status}`);
  return r.text();
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").trim();

/** 제목 앞의 "2026.10.25." 같은 날짜가 있으면 그 날, 없으면 올린 날 */
function albumDate(title: string, posted: string): string {
  const m = title.match(/(20\d{2})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})/);
  const [y, mo, d] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : posted.split(".").map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1) return posted.replaceAll(".", "-");
  return dt.toISOString().slice(0, 10);
}

/** 제목에서 앞 날짜 떼기: "2026.10.25. 주일학교 말씀암송대회" → "주일학교 말씀암송대회" */
const cleanTitle = (t: string) => t.replace(/^\s*20\d{2}[.\-/]\s*\d{1,2}[.\-/]\s*\d{1,2}\.?\s*[_\-]?\s*/, "").trim() || t;

type SharpChain = {
  rotate: () => SharpChain;
  resize: (o: { width: number; withoutEnlargement: boolean }) => SharpChain;
  jpeg: (o: { quality: number; mozjpeg?: boolean }) => SharpChain;
  webp: (o: { quality: number }) => SharpChain;
  toBuffer: () => Promise<Buffer>;
};
type Sharp = (input: Buffer) => SharpChain;

async function loadSharp(): Promise<Sharp | null> {
  try {
    return ((await import("sharp")) as unknown as { default: Sharp }).default;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const { supabase, profile } = await getSession();
  if (profile?.role !== "admin") return NextResponse.json({ error: "관리자만 쓸 수 있습니다." }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  try {
    if (body.action === "list") {
      const page = Math.max(1, Math.min(200, Math.trunc(Number(body.page)) || 1));
      const html = await oldHtml(`/main/sub.html?page=${page}&boardID=${BOARD}`);
      const items = [...html.matchAll(/num=(\d+)[\s\S]*?class="subject"><a>([^<]*)<\/a>[\s\S]*?<span>(\d{4}\.\d{2}\.\d{2})<\/span>/g)].map((m) => ({
        num: Number(m[1]),
        title: decode(m[2]),
        posted: m[3],
      }));
      return NextResponse.json({ page, items });
    }

    if (body.action === "import") {
      const num = Math.trunc(Number(body.num));
      const rawTitle = decode(String(body.title ?? "")).slice(0, 200);
      const posted = String(body.posted ?? "");
      if (!num || !/^\d{4}\.\d{2}\.\d{2}$/.test(posted)) return NextResponse.json({ error: "잘못된 요청" }, { status: 400 });

      const { data: exists } = await supabase.from("photo_albums").select("id").eq("source", BOARD).eq("old_num", num).maybeSingle();
      if (exists) return NextResponse.json({ num, skipped: "이미 옮김" });

      const date = albumDate(rawTitle, posted);
      const html = await oldHtml(`/main/sub.html?Mode=view&boardID=${BOARD}&num=${num}`);
      const all = [
        ...new Set(
          [...html.matchAll(/(?:https?:\/\/www\.ingrace\.church)?(\/user\/saveDir\/[\w/.-]+\.(?:jpe?g|png|gif|webp|mp4|mov))/gi)]
            .map((m) => m[1])
            .filter((u) => !/_thum\./i.test(u)),
        ),
      ];
      const videos = all.filter((u) => /\.(mp4|mov)$/i.test(u)).length;
      const images = all.filter((u) => !/\.(mp4|mov|gif)$/i.test(u));

      const sharp = await loadSharp();
      const photos: { path: string }[] = [];
      let thumb_path: string | null = null;
      let saved = 0;
      for (const [i, u] of images.entries()) {
        const r = await fetch(`${OLD}${u}`, { cache: "no-store" });
        if (!r.ok) continue;
        let buf: Buffer = Buffer.from(await r.arrayBuffer());
        let type = /\.png$/i.test(u) ? "image/png" : /\.webp$/i.test(u) ? "image/webp" : "image/jpeg";
        let ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
        if (sharp) {
          try {
            if (!thumb_path) {
              const t = await sharp(buf).rotate().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
              const tp = `${date}/old-${num}-thumb.webp`;
              const { error } = await supabase.storage.from("albums").upload(tp, new Uint8Array(t), { contentType: "image/webp" });
              if (!error || /exist|duplicate/i.test(error.message)) thumb_path = tp;
            }
            const out: Buffer = await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 75, mozjpeg: true }).toBuffer();
            if (out.length < buf.length) {
              buf = out;
              type = "image/jpeg";
              ext = "jpg";
            }
          } catch {
            /* 줄이지 못하면 원본 */
          }
        }
        if (buf.length > 10 * 1024 * 1024) continue;
        const path = `${date}/old-${num}-${String(i + 1).padStart(2, "0")}.${ext}`;
        const { error } = await supabase.storage.from("albums").upload(path, new Uint8Array(buf), { contentType: type });
        if (error && !/exist|duplicate/i.test(error.message)) return NextResponse.json({ num, error: `사진 저장 실패: ${error.message}` }, { status: 500 });
        photos.push({ path });
        saved += buf.length;
      }

      if (!photos.length) return NextResponse.json({ num, skipped: videos ? `동영상만 있는 글 (${videos}개)` : "사진 없음", videos });

      const { error } = await supabase.from("photo_albums").insert({
        album_date: date,
        title: cleanTitle(rawTitle).slice(0, 200),
        members_only: false,
        photos,
        thumb_path,
        source: BOARD,
        old_num: num,
      });
      if (error) return NextResponse.json({ num, error: `앨범 저장 실패: ${error.message}` }, { status: 500 });
      revalidatePath("/news");
      return NextResponse.json({ num, date, photos: photos.length, videos, kb: Math.round(saved / 1024) });
    }

    if (body.action === "prepare-private") {
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 40) as { num: number; title: string; posted: string; count: number }[];
      const out: { num: number; skipped?: string; uploads?: { path: string; url: string; thumb?: boolean }[] }[] = [];
      for (const it of items) {
        const num = Math.trunc(Number(it.num));
        const posted = String(it.posted ?? "");
        const count = Math.min(80, Math.max(0, Math.trunc(Number(it.count)) || 0));
        if (!num || !/^\d{4}\.\d{2}\.\d{2}$/.test(posted) || !count) {
          out.push({ num, skipped: "사진 없음" });
          continue;
        }
        const { data: exists } = await supabase.from("photo_albums").select("id").eq("source", PRIVATE_BOARD).eq("old_num", num).maybeSingle();
        if (exists) {
          out.push({ num, skipped: "이미 옮김" });
          continue;
        }
        const rawTitle = decode(String(it.title ?? "")).slice(0, 200);
        const date = albumDate(rawTitle, posted);
        const paths = Array.from({ length: count }, (_, i) => `${date}/old-${num}-${String(i + 1).padStart(2, "0")}.jpg`);
        const thumb = `${date}/old-${num}-thumb.jpg`;
        const uploads: { path: string; url: string; thumb?: boolean }[] = [];
        for (const path of [...paths, thumb]) {
          const { data, error } = await supabase.storage.from("albums-private").createSignedUploadUrl(path, { upsert: true });
          if (error || !data) return NextResponse.json({ num, error: `업로드 주소를 만들지 못했습니다: ${error?.message}` }, { status: 500 });
          uploads.push({ path, url: data.signedUrl, ...(path === thumb ? { thumb: true } : {}) });
        }
        const { error } = await supabase.from("photo_albums").insert({
          album_date: date,
          title: cleanTitle(rawTitle).slice(0, 200),
          members_only: true,
          photos: paths.map((path) => ({ path })),
          thumb_path: thumb,
          source: PRIVATE_BOARD,
          old_num: num,
        });
        if (error) return NextResponse.json({ num, error: `앨범 저장 실패: ${error.message}` }, { status: 500 });
        out.push({ num, uploads });
      }
      revalidatePath("/news");
      return NextResponse.json({ items: out });
    }

    return NextResponse.json({ error: "알 수 없는 요청" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "오류" }, { status: 500 });
  }
}
