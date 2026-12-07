"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isValidDate } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const orNull = (s: string) => (s === "" ? null : s);

/* ---------------- 성도 관리 ---------------- */

export async function setMemberStatus(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!id || !["pending", "approved", "rejected"].includes(status)) return;
  await supabase.from("profiles").update({ status }).eq("id", id);
  revalidatePath("/admin/members");
}

export async function updateMember(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireAdmin();
  const id = str(formData, "id");
  if (!id) return { ok: false, message: "잘못된 요청입니다." };

  const role = str(formData, "role");
  const status = str(formData, "status");
  if (id === user.id && (role !== "admin" || status !== "approved")) {
    return { ok: false, message: "본인의 관리자 권한이나 승인 상태는 해제할 수 없습니다." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      name: str(formData, "name"),
      phone: orNull(str(formData, "phone")),
      birth_date: orNull(str(formData, "birth_date")),
      gender: orNull(str(formData, "gender")),
      address: orNull(str(formData, "address")),
      district: orNull(str(formData, "district")),
      position: orNull(str(formData, "position")),
      baptism: orNull(str(formData, "baptism")),
      registered_at: orNull(str(formData, "registered_at")),
      family_note: orNull(str(formData, "family_note")),
      memo: orNull(str(formData, "memo")),
      cell: orNull(str(formData, "cell")),
      registration_stage: ["temporary", "education", "regular"].includes(str(formData, "registration_stage"))
        ? str(formData, "registration_stage")
        : "temporary",
      status,
      role,
    })
    .eq("id", id);

  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  revalidatePath("/admin/members");
  return { ok: true, message: "저장했습니다." };
}

/** 목록에서 등록 단계 바로 바꾸기 */
export async function setMemberStage(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  const stage = str(formData, "registration_stage");
  if (!id || !["temporary", "education", "regular"].includes(stage)) return;
  await supabase.from("profiles").update({ registration_stage: stage }).eq("id", id);
  revalidatePath("/admin/members");
}

/* ---------------- 본문(읽기표) 관리 ---------------- */

export async function saveReading(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const date = str(formData, "reading_date");
  if (!isValidDate(date)) return { ok: false, message: "날짜가 올바르지 않습니다." };

  const { error } = await supabase.from("daily_readings").upsert({
    reading_date: date,
    reference: str(formData, "reference"),
    title: orNull(str(formData, "title")),
    scripture: orNull(String(formData.get("scripture") ?? "").replace(/\r\n/g, "\n").trim()),
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  revalidatePath("/admin/readings");
  revalidatePath(`/meditation/${date}`);
  return { ok: true, message: "본문을 저장했습니다." };
}

/**
 * 읽기표 일괄 등록 — 한 줄에 하나씩: "2026-12-07  시편 23:1-6"
 * (날짜와 본문 사이는 탭, 쉼표, | 또는 공백) — 이미 입력된 본문 내용은 지우지 않습니다.
 */
export async function importReadings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const rows: { reading_date: string; reference: string; updated_at: string }[] = [];
  const bad: number[] = [];
  const now = new Date().toISOString();

  String(formData.get("lines") ?? "")
    .split(/\r?\n/)
    .forEach((line, i) => {
      const t = line.trim();
      if (!t) return;
      const m = t.match(/^(\d{4}-\d{2}-\d{2})\s*[\t,|]?\s*(.+)$/);
      if (!m || !isValidDate(m[1])) return bad.push(i + 1);
      rows.push({ reading_date: m[1], reference: m[2].trim(), updated_at: now });
    });

  if (rows.length === 0) return { ok: false, message: "등록할 줄이 없습니다. 형식: 2026-12-07 시편 23:1-6" };
  const { error } = await supabase.from("daily_readings").upsert(rows, { onConflict: "reading_date" });
  if (error) return { ok: false, message: `등록하지 못했습니다: ${error.message}` };

  revalidatePath("/admin/readings");
  return {
    ok: bad.length === 0,
    message: `${rows.length}일 등록했습니다.${bad.length ? ` 형식이 맞지 않아 건너뛴 줄: ${bad.join(", ")}` : ""}`,
  };
}

export async function deleteReading(formData: FormData) {
  const { supabase } = await requireAdmin();
  const date = str(formData, "reading_date");
  if (!isValidDate(date)) return;
  await supabase.from("daily_readings").delete().eq("reading_date", date);
  await supabase.from("commentaries").delete().eq("reading_date", date);
  revalidatePath("/admin/readings");
  redirect(`/admin/readings?month=${date.slice(0, 7)}`);
}

/* ---------------- 담임목사 해설 ---------------- */

export async function saveCommentary(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireAdmin();
  const date = str(formData, "reading_date");
  if (!isValidDate(date)) return { ok: false, message: "날짜가 올바르지 않습니다." };
  const body = String(formData.get("body") ?? "").replace(/\r\n/g, "\n").trim();

  const { error } = body
    ? await supabase.from("commentaries").upsert({
        reading_date: date,
        body,
        author_id: user.id,
        updated_at: new Date().toISOString(),
      })
    : await supabase.from("commentaries").delete().eq("reading_date", date);

  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  revalidatePath("/admin/readings");
  revalidatePath(`/meditation/${date}`);
  return { ok: true, message: body ? "해설을 저장했습니다." : "해설을 삭제했습니다." };
}
