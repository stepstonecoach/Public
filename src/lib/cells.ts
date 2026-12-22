/**
 * 소속기관(셀처치·부서) 목록 — DB(public.cells)에서 관리자가 관리
 */
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

import type { Mission } from "@/lib/types";

export type Cell = { id: string; name: string; sort_order: number; is_active: boolean; mission_id: string | null };

/** 표시 중인 소속기관 이름 (등록 양식·검증용). 회원 기능 미설정이면 빈 목록 */
export async function getActiveCellNames(): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("cells")
      .select("name")
      .eq("is_active", true)
      .order("sort_order")
      .order("name");
    return ((data ?? []) as { name: string }[]).map((c) => c.name);
  } catch {
    return [];
  }
}

/** 셀보고서를 내지 않는 소속기관 (교적 소속으로만 사용) */
export const NON_REPORT_CELLS = ["교역자"];
export const isReportCell = (name: string) => !NON_REPORT_CELLS.includes(name);

/** 셀보고서에서 고를 수 있는 셀 이름 */
export async function getReportCellNames(): Promise<string[]> {
  return (await getActiveCellNames()).filter(isReportCell);
}

/** 관리자용 전체 목록 (숨김 포함) */
export async function getAllCells(): Promise<Cell[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("cells").select("id, name, sort_order, is_active, mission_id").order("sort_order").order("name");
  return (data ?? []) as Cell[];
}

/** 이름 다듬기: 앞뒤 공백 제거, 연속 공백 하나로, 40자 제한 */
export const cleanCellName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 40);

/** 협력선교지 전체 (기도제목 포함) */
export async function getMissions(): Promise<Mission[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("missions").select("id, name, sort_order, prayer, prayer_updated_at, photo_path, intro").order("sort_order").order("name");
  return (data ?? []) as Mission[];
}

/** 셀 이름 → 협력선교지 (셀보고서용) */
export async function getCellMissionMap(): Promise<Record<string, Mission>> {
  if (!isSupabaseConfigured) return {};
  const supabase = await createClient();
  const [{ data: cells }, missions] = await Promise.all([supabase.from("cells").select("name, mission_id"), getMissions()]);
  const byId = new Map(missions.map((m) => [m.id, m]));
  const map: Record<string, Mission> = {};
  for (const c of (cells ?? []) as { name: string; mission_id: string | null }[]) {
    const m = c.mission_id ? byId.get(c.mission_id) : undefined;
    if (m) map[c.name] = m;
  }
  return map;
}
