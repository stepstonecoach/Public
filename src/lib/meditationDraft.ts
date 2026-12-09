/**
 * 묵상 작성 중인 내용을 브라우저(localStorage)에 임시 보관.
 * - 새 글: 하나의 키에 보관 → 로그인하고 돌아와도 그대로 이어 쓰기
 * - 수정 중인 글: 글마다 따로 보관
 * 저장에 성공하면 지웁니다. localStorage를 쓸 수 없는 환경이면 조용히 건너뜁니다.
 */
export type MeditationDraft = {
  id?: string;
  date: string;
  passage: string;
  content: string;
  prayer: string;
  isPublic: boolean;
};

const NEW_KEY = "grace:meditation-draft";
const keyFor = (id?: string) => (id ? `${NEW_KEY}:${id}` : NEW_KEY);

/** 로그인 후 돌아왔을 때 패널을 다시 여는 표시 */
export const REOPEN_PARAM = "meditate";

export function loadDraft(id?: string): MeditationDraft | null {
  try {
    const raw = window.localStorage.getItem(keyFor(id));
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<MeditationDraft>;
    if (typeof d !== "object" || d === null) return null;
    return {
      id: d.id,
      date: String(d.date ?? ""),
      passage: String(d.passage ?? ""),
      content: String(d.content ?? ""),
      prayer: String(d.prayer ?? ""),
      isPublic: Boolean(d.isPublic),
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: MeditationDraft) {
  try {
    // 본문 범위만 자동으로 채워진 상태는 저장하지 않음 (쓴 글이 있을 때만)
    const empty = !draft.content.trim() && !draft.prayer.trim();
    if (empty) window.localStorage.removeItem(keyFor(draft.id));
    else window.localStorage.setItem(keyFor(draft.id), JSON.stringify(draft));
  } catch {
    /* 저장 공간을 쓸 수 없음 — 무시 */
  }
}

export function clearDraft(id?: string) {
  try {
    window.localStorage.removeItem(keyFor(id));
  } catch {
    /* 무시 */
  }
}
