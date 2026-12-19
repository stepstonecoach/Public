/**
 * 설교 페이지 '다음세대와 함께' 카드 — 내용은 DB(next_gen_cards), 관리자가 /admin/nextgen 에서 올림.
 * 여기에는 네 순간의 제목·안내 문구만 둠 (신 6:7: 앉았을 때·길을 갈 때·누웠을 때·일어날 때)
 */
export type NextGenIcon = "wake" | "meal" | "road" | "sleep";
export type NextGenLine = { when: string; guide: string; text: string; icon: NextGenIcon };
export type NextGenCardRow = {
  sermon_date: string;
  sermon_title: string;
  video_id: string | null;
  theme: string;
  theme_ref: string;
  verse: string;
  verse_ref: string;
  wake: string;
  meal: string;
  road: string;
  sleep: string;
};

export const NEXTGEN_MOMENTS: { key: NextGenIcon; when: string; guide: string }[] = [
  { key: "wake", when: "일어날 때", guide: "매일 아침 자녀를 이렇게 격려해 주세요." },
  { key: "meal", when: "앉았을 때", guide: "식사 중에 대화로 이 진리를 가르쳐 주세요." },
  { key: "road", when: "길을 갈 때", guide: "차에서나 길을 갈 때 이런 대화를 나누어 보세요." },
  { key: "sleep", when: "누웠을 때", guide: "잠자리에서 자녀를 안고 기도해 주세요." },
];

export const NEXTGEN_COLUMNS = "sermon_date, sermon_title, video_id, theme, theme_ref, verse, verse_ref, wake, meal, road, sleep";

export const linesOf = (c: NextGenCardRow): NextGenLine[] =>
  NEXTGEN_MOMENTS.map((m) => ({ icon: m.key, when: m.when, guide: m.guide, text: c[m.key] })).filter((l) => l.text.trim());
