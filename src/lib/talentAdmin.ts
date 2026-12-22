import type { SupabaseClient } from "@supabase/supabase-js";

export type TalentRow = {
  user_id: string;
  name: string;
  cell: string | null;
  reading: number;
  meditation: number;
  total: number;
  last_at: string | null;
};
export type TalentFilters = { year: number; q: string; cell: string; sort: "total" | "name" | "recent" };

export const FIRST_TALENT_YEAR = 2026;

export function parseTalentFilters(sp: Record<string, string | undefined>, thisYear: number): TalentFilters {
  const y = Math.trunc(Number(sp.year));
  const year = y >= FIRST_TALENT_YEAR && y <= thisYear ? y : thisYear;
  const sort = sp.sort === "name" || sp.sort === "recent" ? sp.sort : "total";
  return { year, q: (sp.q ?? "").trim().slice(0, 40), cell: (sp.cell ?? "").slice(0, 40), sort };
}

/** 관리자 달란트 현황 (talent_summary 함수: 관리자만, 묵상 내용 없이 날 수만) */
export async function loadTalentRows(supabase: SupabaseClient, f: TalentFilters) {
  const { data, error } = await supabase.rpc("talent_summary", { p_year: f.year });
  if (error) return { rows: [] as TalentRow[], all: [] as TalentRow[], error: error.message };
  const all = ((data ?? []) as Omit<TalentRow, "total">[]).map((r) => ({ ...r, total: r.reading + r.meditation }));
  let rows = all;
  if (f.q) rows = rows.filter((r) => r.name.includes(f.q));
  if (f.cell) rows = rows.filter((r) => (r.cell ?? "") === f.cell);
  rows = [...rows].sort((a, b) =>
    f.sort === "name"
      ? a.name.localeCompare(b.name, "ko")
      : f.sort === "recent"
        ? (b.last_at ?? "").localeCompare(a.last_at ?? "")
        : b.total - a.total || b.reading - a.reading || a.name.localeCompare(b.name, "ko"),
  );
  return { rows, all, error: null };
}
