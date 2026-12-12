import { createClient } from "@/lib/supabase/server";

export type LetterFile = { path: string; name: string; type: string };
export type MissionLetter = { id: string; mission_id: string; letter_date: string; title: string; files: LetterFile[]; source_key: string | null; created_at: string };
export type LetterView = MissionLetter & { urls: string[] };

/** 기도편지 목록 + 파일 열람용 서명 주소(1시간) — RLS: 승인 성도·관리자만 */
export async function getLettersWithUrls(supabase: Awaited<ReturnType<typeof createClient>>, missionId: string): Promise<LetterView[]> {
  const { data } = await supabase
    .from("mission_letters")
    .select("*")
    .eq("mission_id", missionId)
    .order("letter_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  const letters = (data ?? []) as MissionLetter[];
  const paths = letters.flatMap((l) => l.files.map((f) => f.path));
  const signed = new Map<string, string>();
  for (let i = 0; i < paths.length; i += 100) {
    const { data: s } = await supabase.storage.from("mission-letters").createSignedUrls(paths.slice(i, i + 100), 3600);
    for (const x of s ?? []) if (x.path && x.signedUrl) signed.set(x.path, x.signedUrl);
  }
  return letters.map((l) => ({ ...l, urls: l.files.map((f) => signed.get(f.path) ?? "") }));
}
