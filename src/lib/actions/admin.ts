"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isValidDate } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";
import { parseRegistry } from "@/lib/registry";
import { cleanCellName } from "@/lib/cells";
import { normalizeReference } from "@/lib/readingOcr";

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

  const r = parseRegistry(formData);
  if (!r.name) return { ok: false, message: "성명을 입력해 주세요." };

  const { error } = await supabase
    .from("profiles")
    .update({
      ...r,
      district: orNull(str(formData, "district")),
      family_note: orNull(str(formData, "family_note")),
      memo: orNull(str(formData, "memo")),
      registration_stage: ["temporary", "education", "regular"].includes(str(formData, "registration_stage"))
        ? str(formData, "registration_stage")
        : "temporary",
      consent_directory: formData.get("consent_directory") === "on",
      is_cell_leader: formData.get("is_cell_leader") === "on",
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
    reference: normalizeReference(str(formData, "reference")),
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
      rows.push({ reading_date: m[1], reference: normalizeReference(m[2]), updated_at: now });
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

/* ---------------- 소속기관 (셀처치·부서) ---------------- */

export async function addCell(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const name = cleanCellName(str(formData, "name"));
  if (!name) return { ok: false, message: "소속기관 이름을 입력해 주세요." };

  const { data: last } = await supabase.from("cells").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const next = ((last?.[0] as { sort_order: number } | undefined)?.sort_order ?? 0) + 1;

  const { error } = await supabase.from("cells").insert({ name, sort_order: next });
  if (error) {
    return { ok: false, message: error.code === "23505" ? `'${name}'은(는) 이미 있습니다.` : `추가하지 못했습니다: ${error.message}` };
  }
  revalidatePath("/admin/cells");
  revalidatePath("/signup");
  return { ok: true, message: `'${name}'을(를) 추가했습니다.` };
}

/** 이름·순서·표시 여부 저장. 이름이 바뀌면 그 소속으로 배정된 성도도 새 이름으로 바꿈 */
export async function updateCell(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  const name = cleanCellName(str(formData, "name"));
  const sortOrder = Math.max(0, Math.min(9999, Math.trunc(Number(str(formData, "sort_order")) || 0)));
  const isActive = formData.get("is_active") === "on";
  const missionId = str(formData, "mission_id") || null;
  if (!id || !name) return { ok: false, message: "이름을 입력해 주세요." };

  const { data: before } = await supabase.from("cells").select("name").eq("id", id).maybeSingle();
  const oldName = (before as { name: string } | null)?.name;
  if (!oldName) return { ok: false, message: "이미 삭제된 소속기관입니다." };

  const { error } = await supabase.from("cells").update({ name, sort_order: sortOrder, is_active: isActive, mission_id: missionId }).eq("id", id);
  if (error) {
    return { ok: false, message: error.code === "23505" ? `'${name}'은(는) 이미 있습니다.` : `저장하지 못했습니다: ${error.message}` };
  }
  let moved = 0;
  if (oldName !== name) {
    const { data: updated } = await supabase.from("profiles").update({ cell: name }).eq("cell", oldName).select("id");
    moved = updated?.length ?? 0;
  }
  revalidatePath("/admin/cells");
  revalidatePath("/admin/members");
  revalidatePath("/admin/missions");
  revalidatePath("/signup");
  return { ok: true, message: moved ? `저장했습니다. 배정된 성도 ${moved}명의 소속도 '${name}'(으)로 바꿨습니다.` : "저장했습니다." };
}

/** 삭제 — 배정된 성도가 있으면 삭제하지 않고 '숨김'을 권함 */
export async function deleteCell(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  const { data: cell } = await supabase.from("cells").select("name").eq("id", id).maybeSingle();
  const name = (cell as { name: string } | null)?.name;
  if (!name) return { ok: false, message: "이미 삭제된 소속기관입니다." };

  const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("cell", name);
  if (count) {
    return { ok: false, message: `'${name}'에 배정된 성도가 ${count}명 있어 삭제할 수 없습니다. 대신 '숨김'으로 바꾸면 등록 양식에서만 사라집니다.` };
  }
  const { error } = await supabase.from("cells").delete().eq("id", id);
  if (error) return { ok: false, message: `삭제하지 못했습니다: ${error.message}` };
  revalidatePath("/admin/cells");
  revalidatePath("/signup");
  return { ok: true, message: `'${name}'을(를) 삭제했습니다.` };
}

/* ---------------- 협력선교지 ---------------- */

const refreshMissions = () => {
  revalidatePath("/admin/missions");
  revalidatePath("/admin/cells");
  revalidatePath("/cell-report");
};

/** 기도제목 저장 */
export async function saveMissionPrayer(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  const name = cleanCellName(str(formData, "name"));
  const prayer = str(formData, "prayer").slice(0, 5000);
  const intro = str(formData, "intro").replace(/\r\n/g, "\n").slice(0, 3000);
  if (!id || !name) return { ok: false, message: "선교지 이름을 적어 주세요." };

  const { data: before } = await supabase.from("missions").select("prayer").eq("id", id).maybeSingle();
  const changed = (before as { prayer: string } | null)?.prayer !== prayer;
  const { error } = await supabase
    .from("missions")
    .update({ name, prayer, intro, ...(changed ? { prayer_updated_at: new Date().toISOString() } : {}) })
    .eq("id", id);
  if (error) return { ok: false, message: error.code === "23505" ? `'${name}'은(는) 이미 있습니다.` : `저장하지 못했습니다: ${error.message}` };
  refreshMissions();
  revalidatePath("/news/missions");
  return { ok: true, message: changed ? "기도제목을 업데이트했습니다. 셀보고서에 바로 보입니다." : "저장했습니다." };
}

/** 협력선교사 가정 사진 바꾸기 (파일은 브라우저에서 mission-photos 에 올린 뒤 경로만 저장, 예전 파일은 지움) */
export async function setMissionPhoto(id: string, path: string | null): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  if (!id || (path !== null && !/^[0-9a-f-]{36}\/[\w.-]+$/.test(path))) return { ok: false, message: "잘못된 요청입니다." };
  const { data: before } = await supabase.from("missions").select("photo_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("missions").update({ photo_path: path }).eq("id", id);
  if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  const old = (before as { photo_path: string | null } | null)?.photo_path;
  if (old && old !== path) await supabase.storage.from("mission-photos").remove([old]);
  refreshMissions();
  revalidatePath("/news/missions");
  return { ok: true, message: path ? "사진을 바꿨습니다." : "사진을 지웠습니다." };
}

export async function addMission(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const name = cleanCellName(str(formData, "name"));
  if (!name) return { ok: false, message: "선교지 이름을 적어 주세요." };
  const { data: last } = await supabase.from("missions").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const next = ((last?.[0] as { sort_order: number } | undefined)?.sort_order ?? 0) + 1;
  const { error } = await supabase.from("missions").insert({ name, sort_order: next });
  if (error) return { ok: false, message: error.code === "23505" ? `'${name}'은(는) 이미 있습니다.` : `추가하지 못했습니다: ${error.message}` };
  refreshMissions();
  return { ok: true, message: `'${name}'을(를) 추가했습니다. 소속기관 관리에서 셀과 연결해 주세요.` };
}

/** 삭제 — 연결된 셀은 '선교지 없음'으로, 이미 낸 보고서의 선교지 이름은 그대로 남음 */
export async function deleteMission(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (id) await supabase.from("missions").delete().eq("id", id);
  refreshMissions();
  redirect("/admin/missions");
}

/* ---------------- 그레이스 가이드 비밀 값 ---------------- */

export async function saveGuideSecrets(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { guideSecretFields } = await import("@/data/guide");
  const upserts: { key: string; value: string; updated_at: string }[] = [];
  const removes: string[] = [];
  const now = new Date().toISOString();
  for (const f of guideSecretFields) {
    const v = str(formData, f.key).slice(0, 200);
    if (v) upserts.push({ key: f.key, value: v, updated_at: now });
    else removes.push(f.key);
  }
  if (upserts.length) {
    const { error } = await supabase.from("guide_secrets").upsert(upserts, { onConflict: "key" });
    if (error) return { ok: false, message: `저장하지 못했습니다: ${error.message}` };
  }
  if (removes.length) await supabase.from("guide_secrets").delete().in("key", removes);
  revalidatePath("/guide");
  revalidatePath("/admin/guide");
  return { ok: true, message: "저장했습니다. 그레이스 가이드에 바로 반영됩니다." };
}

/** 임시 비밀번호: 헷갈리는 글자(l·o·0·1) 빼고 영문 4자 + 숫자 4자 (예: kmtr-5821) */
function tempPassword() {
  const letters = "abcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const pick = (s: string, n: number) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => s[x % s.length]).join("");
  return `${pick(letters, 4)}-${pick(digits, 4)}`;
}

/** 관리자: 성도 요청으로 비밀번호 초기화 → 임시 비밀번호를 화면에 한 번 보여 줌 */
export async function resetMemberPassword(memberId: string): Promise<{ ok: boolean; message: string; email?: string; password?: string }> {
  const { supabase } = await requireAdmin();
  if (!memberId) return { ok: false, message: "성도를 찾지 못했습니다." };
  const password = tempPassword();
  const { error } = await supabase.rpc("admin_reset_password", { p_user: memberId, p_password: password });
  if (error) return { ok: false, message: error.message };
  const { data } = await supabase.from("profiles").select("email").eq("id", memberId).maybeSingle();
  return { ok: true, message: "비밀번호를 초기화했습니다.", email: (data as { email?: string } | null)?.email ?? "", password };
}
