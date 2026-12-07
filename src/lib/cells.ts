/**
 * 소속기관(셀처치·부서) 목록 — DB(public.cells)에서 관리자가 관리
 */
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type Cell = { id: string; name: string; sort_order: number; is_active: boolean };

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

/** 관리자용 전체 목록 (숨김 포함) */
export async function getAllCells(): Promise<Cell[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("cells").select("id, name, sort_order, is_active").order("sort_order").order("name");
  return (data ?? []) as Cell[];
}

/** 이름 다듬기: 앞뒤 공백 제거, 연속 공백 하나로, 40자 제한 */
export const cleanCellName = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 40);
