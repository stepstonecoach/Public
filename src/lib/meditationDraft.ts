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
    const empty = !draft.content.trim() && !draft.prayer.trim() && !draft.passage.trim();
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

/**
 * 성서유니온 매일성경 공식 사이트를 화면 왼쪽 팝업으로 엽니다.
 * PC: 왼쪽 위(0,0)에 500×800 창 → 오른쪽 패널에서 묵상을 쓰면서 볼 수 있음
 * 모바일: 브라우저가 크기를 무시하고 새 탭(팝업)으로 엽니다.
 * 팝업이 차단되면 false 를 돌려줍니다.
 */
export function openScripturePopup(url: string): boolean {
  const features = "popup=yes,left=0,top=0,width=500,height=800,scrollbars=yes,resizable=yes";
  const win = window.open(url, "su-today", features);
  if (!win) return false;
  try {
    win.opener = null; // 열린 외부 사이트가 이 페이지를 조작하지 못하게
    win.focus();
  } catch {
    /* 무시 */
  }
  return true;
}
