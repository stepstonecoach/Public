"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isValidDate } from "@/lib/meditations";
import { isUuid } from "@/lib/news";
import type { ActionState } from "@/lib/types";

const str = (fd: FormData, k: string, n: number) => String(fd.get(k) ?? "").replace(/\r\n/g, "\n").trim().slice(0, n);

/** 관리자: 배너 팝업 저장 (새로 만들기·고치기) */
export async function saveBanner(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const theme = String(fd.get("theme") ?? "night");
  const href = str(fd, "button_href", 300);
  const row = {
    theme: ["night", "xmas", "dawn"].includes(theme) ? theme : "night",
    kicker: str(fd, "kicker", 40),
    title: str(fd, "title", 40).replace(/\s+/g, " "),
    subtitle: str(fd, "subtitle", 200),
    when_text: str(fd, "when_text", 60),
    where_text: str(fd, "where_text", 60),
    extra: str(fd, "extra", 300),
    button_label: str(fd, "button_label", 30),
    button_href: href,
    start_date: str(fd, "start_date", 10) || null,
    end_date: str(fd, "end_date", 10) || null,
    active: fd.get("active") === "on",
  };
  if (!row.title) return { ok: false, message: "제목을 적어 주세요." };
  if (row.start_date && !isValidDate(row.start_date)) return { ok: false, message: "보이기 시작 날짜를 확인해 주세요." };
  if (row.end_date && !isValidDate(row.end_date)) return { ok: false, message: "보이기 끝 날짜를 확인해 주세요." };
  if (row.start_date && row.end_date && row.end_date < row.start_date) return { ok: false, message: "끝 날짜가 시작 날짜보다 앞입니다." };
  if (href && !/^(\/[^\s]*|https:\/\/[^\s]+)$/.test(href)) return { ok: false, message: "버튼 연결 주소는 /location 처럼 / 로 시작하거나 https:// 로 시작해야 합니다." };
  if (row.button_label && !href) return { ok: false, message: "버튼 연결 주소를 적어 주세요. (버튼이 필요 없으면 버튼 글자를 비우세요)" };

  const { error } = isUuid(id)
    ? await supabase.from("banners").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id)
    : await supabase.from("banners").insert(row);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  revalidatePath("/admin/news/banners");
  redirect("/admin/news/banners?saved=1");
}

/** 관리자: 배너 삭제 */
export async function deleteBanner(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (isUuid(id)) await supabase.from("banners").delete().eq("id", id);
  revalidatePath("/admin/news/banners");
  redirect("/admin/news/banners?saved=deleted");
}
