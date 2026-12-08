import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import type { BulletinFile } from "@/lib/types";

/**
 * 기존 홈페이지(ingrace.church) 주보 게시판 → 새 홈페이지 주보로 옮기기 (관리자 전용, 한 번 쓰는 도구)
 *  POST { action: "list", page }                  → 그 쪽의 주보 목록 [{num, title, posted}]
 *  POST { action: "import", num, title, posted }  → 그 주보의 이미지를 줄여 저장하고 주보 글로 등록
 * 이미 같은 날짜 주보가 있으면 건너뜀 (여러 번 실행해도 안전)
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const OLD = "http://www.ingrace.church";
const BOARD = "www26";

type Item = { num: number; title: string; posted: string };

async function oldHtml(path: string) {
  const r = await fetch(`${OLD}${path}`, { cache: "no-store", headers: { "User-Agent": "Mozilla/5.0 (church-web migration)" } });
  if (!r.ok) throw new Error(`기존 홈페이지 응답 ${r.status}`);
  return r.text();
}

function decode(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .trim();
}

/** "12월 6일 주보" + 올린 날 2026.12.04 → 2026-12-06 (못 읽으면 올린 날) */
function sundayOf(title: string, posted: string): string {
  const [py, pm, pd] = posted.split(".").map(Number);
  const m = title.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
  if (!m) return `${py}-${String(pm).padStart(2, "0")}-${String(pd).padStart(2, "0")}`;
  const month = Number(m[1]);
  const day = Number(m[2]);
  let year = py;
  if (month - pm > 6) year -= 1; // 1월에 올린 12월 주보
  if (pm - month > 6) year += 1; // 12월에 미리 올린 1월 주보
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCMonth() !== month - 1) return `${py}-${String(pm).padStart(2, "0")}-${String(pd).padStart(2, "0")}`;
  return d.toISOString().slice(0, 10);
}

/** 앞서 중간에 멈춘 적이 있어 같은 파일이 이미 있으면 그대로 씀 */
const isDuplicate = (msg: string) => /exist|duplicate/i.test(msg);

type Sharp = (input: Buffer) => {
  rotate: () => ReturnType<Sharp>;
  resize: (o: { width: number; withoutEnlargement: boolean }) => ReturnType<Sharp>;
  jpeg: (o: { quality: number; mozjpeg?: boolean }) => ReturnType<Sharp>;
  webp: (o: { quality: number }) => ReturnType<Sharp>;
  toBuffer: () => Promise<Buffer>;
};

async function loadSharp(): Promise<Sharp | null> {
  try {
    const mod = (await import("sharp")) as unknown as { default: Sharp };
    return mod.default;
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
      const items: Item[] = [...html.matchAll(/num=(\d+)[\s\S]*?class="subject"><a>([^<]*)<\/a>[\s\S]*?<span>(\d{4}\.\d{2}\.\d{2})<\/span>/g)].map(
        (m) => ({ num: Number(m[1]), title: decode(m[2]), posted: m[3] }),
      );
      return NextResponse.json({ page, items });
    }

    if (body.action === "import") {
      const num = Math.trunc(Number(body.num));
      const title = decode(String(body.title ?? "")).slice(0, 100);
      const posted = String(body.posted ?? "");
      if (!num || !/^\d{4}\.\d{2}\.\d{2}$/.test(posted)) return NextResponse.json({ error: "잘못된 요청" }, { status: 400 });
      const date = sundayOf(title, posted);

      const { data: exists } = await supabase.from("bulletins").select("id").eq("bulletin_date", date).maybeSingle();
      if (exists) return NextResponse.json({ num, date, skipped: "같은 날짜 주보가 이미 있음" });

      const html = await oldHtml(`/main/sub.html?Mode=view&boardID=${BOARD}&num=${num}`);
      const urls = [
        ...new Set(
          [...html.matchAll(new RegExp(`/user/saveDir/board/${BOARD}/${num}_[\\w-]+\\.(?:jpe?g|png|gif|webp|pdf)`, "gi"))]
            .map((m) => m[0])
            .filter((u) => !/_thum\./i.test(u)),
        ),
      ].sort((a, b) => Number(a.match(/_(\d+)\.\w+$/)?.[1] ?? 0) - Number(b.match(/_(\d+)\.\w+$/)?.[1] ?? 0));

      const sharp = await loadSharp();
      const files: BulletinFile[] = [];
      let thumb_path: string | null = null;
      let saved = 0;

      for (const [i, u] of urls.entries()) {
        const r = await fetch(`${OLD}${u}`, { cache: "no-store" });
        if (!r.ok) continue;
        let buf: Buffer = Buffer.from(await r.arrayBuffer());
        const isPdf = /\.pdf$/i.test(u);
        let type = isPdf ? "application/pdf" : /\.png$/i.test(u) ? "image/png" : /\.webp$/i.test(u) ? "image/webp" : "image/jpeg";
        let ext = isPdf ? "pdf" : type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";

        if (!isPdf && sharp) {
          try {
            // 화면에 충분한 크기로 줄이고 다시 압축 (저장 공간 절약)
            if (!thumb_path) {
              const t = await sharp(buf).rotate().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
              const tp = `${date}/old-${num}-thumb.webp`;
              const { error } = await supabase.storage.from("bulletins").upload(tp, new Uint8Array(t), { contentType: "image/webp" });
              if (!error || isDuplicate(error.message)) thumb_path = tp;
            }
            const out: Buffer = await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
            if (out.length < buf.length) {
              buf = out;
              type = "image/jpeg";
              ext = "jpg";
            }
          } catch {
            /* 줄이지 못하면 원본 그대로 */
          }
        }
        if (!isPdf && type === "image/gif") continue; // 저장소 허용 형식 아님

        const path = `${date}/old-${num}-${i + 1}.${ext}`;
        const { error } = await supabase.storage.from("bulletins").upload(path, new Uint8Array(buf), { contentType: type });
        if (error && !isDuplicate(error.message)) return NextResponse.json({ num, date, error: `파일 저장 실패: ${error.message}` }, { status: 500 });
        files.push({ path, name: `${i + 1}면.${ext}`, type });
        saved += buf.length;
      }

      const { error } = await supabase.from("bulletins").insert({ bulletin_date: date, title: title || "주보", files, thumb_path });
      if (error) return NextResponse.json({ num, date, error: `주보 저장 실패: ${error.message}` }, { status: 500 });
      revalidatePath("/news");
      return NextResponse.json({ num, date, files: files.length, kb: Math.round(saved / 1024), compressed: !!sharp });
    }

    return NextResponse.json({ error: "알 수 없는 요청" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "오류" }, { status: 500 });
  }
}
