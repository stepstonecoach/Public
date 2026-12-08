"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isValidDate } from "@/lib/meditations";
import { isUuid } from "@/lib/news";
import type { ActionState, BulletinFile } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const refresh = () => {
  revalidatePath("/news");
  revalidatePath("/admin/news");
  revalidatePath("/");
};

/* ---------- 공지사항 ---------- */

export async function saveNotice(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = str(fd, "id");
  const title = str(fd, "title").replace(/\s+/g, " ").slice(0, 100);
  const body = str(fd, "body").slice(0, 10000);
  const popup = fd.get("popup") === "on";
  const popupStart = str(fd, "popup_start");
  const popupUntil = str(fd, "popup_until");
  const repeat = str(fd, "popup_repeat");
  if (!title) return { ok: false, message: "제목을 적어 주세요." };
  if (popupStart && !isValidDate(popupStart)) return { ok: false, message: "팝업 시작일을 확인해 주세요." };
  if (popupUntil && !isValidDate(popupUntil)) return { ok: false, message: "팝업 종료일을 확인해 주세요." };
  if (popupStart && popupUntil && popupUntil < popupStart) return { ok: false, message: "팝업 종료일이 시작일보다 앞입니다." };

  const popupRepeat = ["daily", "weekly", "monthly", "custom"].includes(repeat) ? repeat : "daily";
  const nums = (key: string, min: number, max: number) =>
    [...new Set(fd.getAll(key).map((v) => Number(v)).filter((n) => Number.isInteger(n) && n >= min && n <= max))].sort((a, b) => a - b);
  const weekdays = nums("popup_weekdays", 0, 6);
  const monthdays = nums("popup_monthdays", 1, 31);
  const dates = [...new Set(str(fd, "popup_dates").split(",").map((d) => d.trim()).filter(isValidDate))].sort().slice(0, 100);
  if (popup && popupRepeat === "weekly" && !weekdays.length) return { ok: false, message: "팝업을 띄울 요일을 하나 이상 골라 주세요." };
  if (popup && popupRepeat === "monthly" && !monthdays.length) return { ok: false, message: "팝업을 띄울 날짜(매월)를 하나 이상 골라 주세요." };
  if (popup && popupRepeat === "custom" && !dates.length) return { ok: false, message: "팝업을 띄울 날짜를 하나 이상 추가해 주세요." };

  const row = {
    title,
    body,
    pinned: fd.get("pinned") === "on",
    popup,
    popup_start: popupStart || null,
    popup_until: popupUntil || null,
    popup_repeat: popupRepeat,
    popup_weekdays: popupRepeat === "weekly" ? weekdays : [],
    popup_monthdays: popupRepeat === "monthly" ? monthdays : [],
    popup_dates: popupRepeat === "custom" ? dates : [],
  };
  const { error } = isUuid(id)
    ? await supabase.from("notices").update(row).eq("id", id)
    : await supabase.from("notices").insert(row);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  refresh();
  redirect("/admin/news?saved=notice");
}

export async function deleteNotice(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(fd, "id");
  if (isUuid(id)) await supabase.from("notices").delete().eq("id", id);
  refresh();
  redirect("/admin/news?saved=deleted");
}

/* ---------- 주보 ---------- */

/** 파일은 브라우저에서 저장소(bulletins)에 먼저 올리고, 여기서는 목록만 저장 */
export async function saveBulletin(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = str(fd, "id");
  const date = str(fd, "bulletin_date");
  if (!isValidDate(date)) return { ok: false, message: "주보 날짜를 골라 주세요." };

  let files: BulletinFile[] = [];
  try {
    files = (JSON.parse(str(fd, "files") || "[]") as BulletinFile[])
      .filter((f) => typeof f?.path === "string" && /^[\w./-]+$/.test(f.path) && !f.path.includes(".."))
      .map((f) => ({ path: f.path, name: String(f.name ?? "").slice(0, 120), type: String(f.type ?? "") }))
      .slice(0, 20);
  } catch {
    return { ok: false, message: "첨부 파일 목록을 읽지 못했습니다." };
  }

  const row = { bulletin_date: date, title: str(fd, "title").slice(0, 100), body: str(fd, "body").slice(0, 20000) || null, files };
  const { error } = isUuid(id)
    ? await supabase.from("bulletins").update(row).eq("id", id)
    : await supabase.from("bulletins").insert(row);
  if (error) {
    return { ok: false, message: error.code === "23505" ? "이 날짜의 주보가 이미 있습니다. 목록에서 열어 고쳐 주세요." : `저장하지 못했습니다: ${error.message}` };
  }

  // 목록에서 빠진 파일은 저장소에서도 지움
  const removed = str(fd, "removed")
    .split("\n")
    .map((s) => s.trim())
    .filter((p) => p && /^[\w./-]+$/.test(p) && !files.some((f) => f.path === p));
  if (removed.length) await supabase.storage.from("bulletins").remove(removed);

  refresh();
  redirect("/admin/news?tab=bulletin&saved=bulletin");
}

export async function deleteBulletin(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(fd, "id");
  if (isUuid(id)) {
    const { data } = await supabase.from("bulletins").select("files, thumb_path").eq("id", id).maybeSingle();
    const paths = ((data?.files ?? []) as BulletinFile[]).map((f) => f.path);
    if (data?.thumb_path) paths.push(data.thumb_path as string);
    if (paths.length) await supabase.storage.from("bulletins").remove(paths);
    await supabase.from("bulletins").delete().eq("id", id);
  }
  refresh();
  redirect("/admin/news?tab=bulletin&saved=deleted");
}
