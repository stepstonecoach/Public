"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { syncVideos } from "@/lib/videos";
import { parseVideoTitle, youtubeId, type VideoKind } from "@/lib/videoTitle";
import { todayKST } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";

const refresh = () => {
  revalidatePath("/");
  revalidatePath("/sermons");
  revalidatePath("/admin/videos");
};

/** 관리자: 지금 바로 유튜브에서 새 영상 가져오기 */
export async function syncNow(_prev: ActionState): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  try {
    const { checked, added } = await syncVideos(supabase, "");
    refresh();
    return { ok: true, message: added ? `새 영상 ${added}편을 가져왔습니다.` : `새 영상이 없습니다. (최근 ${checked}편 확인)` };
  } catch (err) {
    return { ok: false, message: `가져오지 못했습니다: ${err instanceof Error ? err.message : String(err)}` };
  }
}

/** 관리자: 목록에서 숨기기/다시 보이기, 주일 설교↔기도회 바꾸기 */
export async function updateVideo(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("video_id") ?? "");
  const op = String(formData.get("op") ?? "");
  if (!id) return;
  if (op === "hide" || op === "show") await supabase.from("videos").update({ hidden: op === "hide" }).eq("video_id", id);
  if (op === "sermon" || op === "prayer" || op === "special") await supabase.from("videos").update({ kind: op }).eq("video_id", id);
  if (op === "delete") await supabase.from("videos").delete().eq("video_id", id).eq("source", "manual");
  refresh();
}

const KINDS: VideoKind[] = ["sermon", "prayer", "special"];
const clip = (v: FormDataEntryValue | null, n: number) => String(v ?? "").trim().slice(0, n);

/** 유튜브 제목 읽기 (oEmbed — 키 필요 없음). 실패하면 빈 값 */
async function youtubeTitle(id: string): Promise<string> {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return "";
    const j = (await res.json()) as { title?: string };
    return j.title ?? "";
  } catch {
    return "";
  }
}

/** 관리자: 유튜브 주소로 영상 직접 추가 (절기·특별 영상 등). 이미 있는 영상이면 내용을 바꿈 */
export async function addVideo(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = youtubeId(String(formData.get("url") ?? ""));
  if (!id) return { ok: false, message: "유튜브 영상 주소를 확인해 주세요. (예: https://www.youtube.com/watch?v=… 또는 https://youtu.be/…)" };
  const kindIn = String(formData.get("kind") ?? "special") as VideoKind;
  const kind: VideoKind = KINDS.includes(kindIn) ? kindIn : "special";

  let title = clip(formData.get("title"), 200);
  let scripture = clip(formData.get("scripture"), 200);
  let preacher = clip(formData.get("preacher"), 60);
  let service = clip(formData.get("service"), 60);
  let date = clip(formData.get("video_date"), 10);

  // 빈 칸은 유튜브 제목에서 채움
  if (!title || !date || !scripture || !preacher || !service) {
    const raw = await youtubeTitle(id);
    if (raw) {
      const p = parseVideoTitle(raw);
      title ||= (p.title || raw).slice(0, 200);
      scripture ||= p.scripture.slice(0, 200);
      preacher ||= p.preacher.slice(0, 60);
      service ||= p.service.slice(0, 60);
      date ||= p.date ?? "";
    }
  }
  if (!title) return { ok: false, message: "유튜브에서 제목을 읽지 못했습니다. 제목을 직접 적어 주세요. (비공개 영상은 읽을 수 없습니다)" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = todayKST();

  const { error } = await supabase
    .from("videos")
    .upsert({ video_id: id, kind, video_date: date, title, scripture, preacher, service, source: "manual", hidden: false }, { onConflict: "video_id" });
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  refresh();
  return { ok: true, message: `추가했습니다: ${date} ${title}` };
}
