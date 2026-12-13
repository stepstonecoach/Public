"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireCellLeader } from "@/lib/auth";
import { getCellMissionMap, getReportCellNames } from "@/lib/cells";
import { count, parseAttendees, parseProspects, totalCount } from "@/lib/cellReports";
import { isValidDate } from "@/lib/meditations";
import type { ActionState } from "@/lib/types";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const text = (fd: FormData, key: string, max: number) => {
  const s = str(fd, key).slice(0, max);
  return s === "" ? null : s;
};
const time = (fd: FormData, key: string) => {
  const s = str(fd, key);
  return /^\d{2}:\d{2}$/.test(s) ? s : null;
};

/** 주간 셀보고서 제출·수정 (셀리더) */
export async function saveCellReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user, profile } = await requireCellLeader();
  const id = str(formData, "id");

  const cell = str(formData, "cell");
  const cells = await getReportCellNames();
  if (!cell) return { ok: false, message: "셀이나 부서를 골라 주세요." };
  // 수정할 때는 지금 숨김 처리된 셀이라도 원래 값은 허용
  if (!cells.includes(cell) && !id) return { ok: false, message: "목록에 있는 셀이나 부서를 골라 주세요." };

  const meetingDate = str(formData, "meeting_date");
  if (!isValidDate(meetingDate)) return { ok: false, message: "모임 날짜를 확인해 주세요." };

  const meetingType = str(formData, "meeting_type");
  if (!["offline", "online", "skip"].includes(meetingType)) return { ok: false, message: "이번 주 모임 방식을 골라 주세요." };
  const skipped = meetingType === "skip";

  const attendees = skipped ? [] : parseAttendees(str(formData, "attendees"));
  const extra = skipped ? 0 : count(formData.get("extra_count"));
  const youth = skipped ? 0 : count(formData.get("youth_count"));
  const newcomer = skipped ? 0 : count(formData.get("newcomer_count"));
  const total = totalCount(attendees, extra);
  if (youth > total || newcomer > total) {
    return { ok: false, message: "어린이·청소년이나 첫 참석 인원이 전체 참석보다 많습니다." };
  }

  const wordLife = text(formData, "word_life", 5000);
  if (!skipped && !wordLife) return { ok: false, message: "함께 나눈 말씀과 삶을 한 줄이라도 적어 주세요." };

  const careRequest = str(formData, "care_request");
  const mission = (await getCellMissionMap())[cell]?.name ?? null;

  const row = {
    cell,
    reporter_name: str(formData, "reporter_name").slice(0, 40) || profile.name,
    meeting_type: meetingType,
    meeting_date: meetingDate,
    start_time: skipped ? null : time(formData, "start_time"),
    end_time: skipped ? null : time(formData, "end_time"),
    attendees,
    extra_count: extra,
    youth_count: youth,
    newcomer_count: newcomer,
    total_count: total,
    word_life: wordLife,
    cell_prayer: text(formData, "cell_prayer", 3000),
    church_prayer: text(formData, "church_prayer", 3000),
    mission,
    mission_prayer: text(formData, "mission_prayer", 3000),
    rest_note: skipped ? text(formData, "rest_note", 1000) : null,
    prospects: parseProspects(str(formData, "prospects")),
    care_request: ["none", "call", "visit"].includes(careRequest) ? careRequest : "none",
    care_note: text(formData, "care_note", 3000),
  };

  const { error } = id
    ? await supabase.from("cell_reports").update(row).eq("id", id).eq("author_id", user.id)
    : await supabase.from("cell_reports").insert(row);
  if (error) return { ok: false, message: `제출하지 못했습니다: ${error.message}` };

  revalidatePath("/cell-report");
  revalidatePath("/admin/cell-reports");
  redirect(`/cell-report?saved=${id ? "updated" : "new"}`);
}

/** 보고서 삭제 (작성자 본인) */
export async function deleteCellReport(formData: FormData) {
  const { supabase, user } = await requireCellLeader();
  const id = str(formData, "id");
  if (id) await supabase.from("cell_reports").delete().eq("id", id).eq("author_id", user.id);
  revalidatePath("/cell-report");
  revalidatePath("/admin/cell-reports");
  redirect("/cell-report?saved=deleted");
}

/** 관리자: 보고서 삭제 */
export async function adminDeleteCellReport(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (id) await supabase.from("cell_reports").delete().eq("id", id);
  revalidatePath("/admin/cell-reports");
  redirect("/admin/cell-reports");
}
