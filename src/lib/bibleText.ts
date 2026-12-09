/**
 * 개역개정 본문 파일(대한성서공회에서 받은 텍스트) 읽기 + 날짜별 본문 범위에 맞춰 본문 만들기
 * 파일 형식: 책 이름 줄, "제 N 장", 소제목 줄, "1) 각주" 줄, 그리고 "창1:1태초에 … 창1:2그 땅이 …" 처럼 절 표시가 붙은 본문 줄
 * 본문 줄만 쓰고, 소제목·각주 줄은 버림. 본문 안의 각주 번호 "1)"와 문단 표시 "○"도 지움
 */

/** 성경 66권: [파일의 약어, 이름, 다른 이름들] */
export const BIBLE_BOOKS: [string, string, ...string[]][] = [
  ["창", "창세기"], ["출", "출애굽기"], ["레", "레위기"], ["민", "민수기"], ["신", "신명기"],
  ["수", "여호수아"], ["삿", "사사기"], ["룻", "룻기"], ["삼상", "사무엘상"], ["삼하", "사무엘하"],
  ["왕상", "열왕기상"], ["왕하", "열왕기하"], ["대상", "역대상"], ["대하", "역대하"], ["스", "에스라"],
  ["느", "느헤미야"], ["에", "에스더"], ["욥", "욥기"], ["시", "시편"], ["잠", "잠언"],
  ["도", "전도서", "전"], ["아", "아가"], ["사", "이사야"], ["렘", "예레미야"], ["애", "예레미야애가"],
  ["겔", "에스겔"], ["단", "다니엘"], ["호", "호세아"], ["욜", "요엘"], ["암", "아모스"],
  ["옵", "오바댜"], ["욘", "요나"], ["미", "미가"], ["나", "나훔"], ["합", "하박국"],
  ["습", "스바냐"], ["학", "학개"], ["슥", "스가랴"], ["말", "말라기"],
  ["마", "마태복음"], ["막", "마가복음"], ["눅", "누가복음"], ["요", "요한복음"], ["행", "사도행전"],
  ["롬", "로마서"], ["고전", "고린도전서"], ["고후", "고린도후서"], ["갈", "갈라디아서"], ["엡", "에베소서"],
  ["빌", "빌립보서"], ["골", "골로새서"], ["살전", "데살로니가전서"], ["살후", "데살로니가후서"], ["딤전", "디모데전서"],
  ["딤후", "디모데후서"], ["딛", "디도서"], ["몬", "빌레몬서"], ["히", "히브리서"], ["약", "야고보서"],
  ["벧전", "베드로전서"], ["벧후", "베드로후서"], ["요일", "요한일서", "요한1서"], ["요이", "요한이서", "요한2서"], ["요삼", "요한삼서", "요한3서"],
  ["유", "유다서"], ["계", "요한계시록"],
];

export type Verse = { book: string; chapter: number; verse: number; text: string; /** 두 절이 합쳐진 경우("18-19") 끝 절 */ to?: number };

const ABBRS = [...BIBLE_BOOKS.map((b) => b[0])].sort((a, b) => b.length - a.length);
// "창1:1" · "몬:1"(한 장짜리 책) — 앞 글자에 붙어 있어도 찾음
// 절 번호 뒤에 바로 각주 번호가 붙은 경우("출39:355)증거") → 35절 + 각주 5)
// 약어와 장 사이 띄어쓰기("창 49:12")도 허용. 뒤에 "-"가 오면 관련 구절 표시("눅 8:4-8")라 제외
const MARK_STRICT = new RegExp(`(${ABBRS.join("|")})\\d{0,3}:\\d{1,3}(?=\\d\\)|[^\\d)\\-,;~\\s])`);
const MARK = new RegExp(`(${ABBRS.join("|")}) ?(\\d{1,3})?:(\\d{1,3}(?:_\\d{1,3})?)(?=\\d\\)|[^\\d)\\-,;~])`, "g");

const clean = (s: string) =>
  s
    .replace(/&#\d+;\)/g, "") // 각주 표시 ᄀ)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[○◯]/g, "")
    .replace(/(?<![\d(])\d{1,2}\)/g, "") // 각주 번호 1)
    .replace(/\s+/g, " ")
    .trim();

/**
 * 파일 전체 텍스트 → 절 목록 (책·장·절 순서)
 * 파일의 작은 오류도 견딤: 같은 표시가 두 번 붙은 경우("막4:1막4:1"), 장 번호 오타("눅22:1눅21:1"),
 * 표시가 빠진 첫 절(줄 앞부분 글 = 빠진 앞 절), 다음 줄로 이어진 본문
 */
export function parseBibleText(text: string): Verse[] {
  const map = new Map<string, Verse>();
  const key = (b: string, c: number, v: number) => `${b}|${c}|${v}`;
  let last: Verse | null = null;

  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line0 = raw.trim();
    if (!line0) continue;
    // 본문 줄: 띄어쓰기 없는 절 표시가 하나라도 있는 줄 (각주 "1) …"·관련 구절 "눅 8:4-8" 줄은 제외)
    if (/^\d{1,2}\)/.test(line0) || !MARK_STRICT.test(line0)) continue;
    // 합쳐진 절 "신6:18-신6:19" → "신6:18_19", 약어 사이 띄어쓰기 "왕 하2:22" → "왕하2:22"
    const line = line0
      .replace(/(삼|왕|대|고|살|딤|벧|요) (상|하|전|후|일|이|삼)(\d)/g, "$1$2$3")
      .replace(new RegExp(`(${ABBRS.join("|")})(\\d{0,3}):(\\d{1,3})- ?\\1\\2:(\\d{1,3})`, "g"), "$1$2:$3_$4");
    const marks = [...line.matchAll(MARK)].filter((m) => Number(m[2] ?? 1) <= 150 && parseInt(m[3]) <= 176);
    if (!marks.length) continue; // 책 이름·장 표시·소제목·각주·관련 구절 줄

    // 줄 맨 앞, 첫 표시 전에 글이 있으면: 표시가 빠진 앞 절이거나 앞 줄에서 이어진 본문
    const lead = clean(line.slice(0, marks[0].index));
    if (lead && !/^[;)(,\s]*$/.test(lead)) {
      const m = marks[0];
      const b = m[1];
      const c = Number(m[2] ?? 1);
      const v = parseInt(m[3]);
      if (v > 1 && !map.has(key(b, c, v - 1))) map.set(key(b, c, v - 1), { book: b, chapter: c, verse: v - 1, text: lead });
      else if (last) last.text = `${last.text} ${lead}`.trim();
    }

    for (let i = 0; i < marks.length; i++) {
      const m = marks[i];
      const b = m[1];
      const c = Number(m[2] ?? 1);
      const v = parseInt(m[3]);
      const to = m[3].includes("_") ? Number(m[3].split("_")[1]) : undefined;
      let end = i + 1 < marks.length ? marks[i + 1].index! : line.length;
      let body = line.slice(m.index! + m[0].length, end);
      // 표시가 연달아 두 번 → 앞 표시의 번호로, 뒤 표시 다음 글을 본문으로
      while (!body.trim() && i + 1 < marks.length && marks[i + 1].index === m.index! + m[0].length) {
        i++;
        end = i + 1 < marks.length ? marks[i + 1].index! : line.length;
        body = line.slice(marks[i].index! + marks[i][0].length, end);
      }
      const t = clean(body);
      const k = key(b, c, v);
      const prev = map.get(k);
      const verse = prev ? { ...prev, text: `${prev.text} ${t}`.trim() } : { book: b, chapter: c, verse: v, text: t, ...(to ? { to } : {}) };
      map.set(k, verse);
      last = verse;
    }
  }

  const order = new Map(BIBLE_BOOKS.map((bk, i) => [bk[0], i]));
  const list = [...map.values()]
    .filter((x) => x.text)
    .sort((a, b) => (order.get(a.book)! - order.get(b.book)!) || a.chapter - b.chapter || a.verse - b.verse);

  // 약어 없이 숫자만 붙은 절("…주었음이라10(이전에는") → 앞 절에서 떼어 냄
  const out: Verse[] = [];
  for (let i = 0; i < list.length; i++) {
    const cur = list[i];
    const next = list[i + 1];
    const want = (cur.to ?? cur.verse) + 1;
    if (next && next.book === cur.book && next.chapter === cur.chapter && next.verse > want) {
      const m = cur.text.match(new RegExp(`^(.*[^\\d\\s])\\s*${want}(?=[^\\d)])(.*)$`));
      if (m) {
        out.push({ ...cur, text: m[1].trim() }, { book: cur.book, chapter: cur.chapter, verse: want, text: m[2].trim() });
        continue;
      }
    }
    out.push(cur);
  }
  return out;
}

/** "이사야 50:4-51:8" · "요한복음 1:1-18" · "에스겔 40-42장" · "빌레몬서 1:1-16" → 범위 */
export function parseReference(ref: string): { book: string; from: [number, number]; to: [number, number] } | null {
  const s = ref.replace(/\s+/g, " ").trim();
  const m = s.match(/^([가-힣0-9]+)\s*(\d+)(?::(\d+)[a-z]?)?(?:\s*-\s*(\d+)(?::(\d+)[a-z]?)?)?\s*(장)?/);
  if (!m) return null;
  const name = m[1];
  const book = BIBLE_BOOKS.find((b) => b.slice(1).includes(name) || b[0] === name)?.[0];
  if (!book) return null;
  const c1 = Number(m[2]);
  if (!m[3]) {
    // 장 단위: "40-42장", "23장"
    const c2 = m[4] ? Number(m[4]) : c1;
    return { book, from: [c1, 1], to: [c2, 999] };
  }
  const v1 = Number(m[3]);
  if (!m[4]) return { book, from: [c1, v1], to: [c1, v1] };
  // "50:4-51:8" 또는 "1:18-25"
  return m[5] ? { book, from: [c1, v1], to: [Number(m[4]), Number(m[5])] } : { book, from: [c1, v1], to: [c1, Number(m[4])] };
}

/**
 * 절 목록 → 화면용 본문 "4 말씀… 5 말씀… 51:1 말씀…" (장이 바뀌면 "장:절")
 * ScriptureText 가 절 번호를 초록색으로 이어서 보여 줌
 */
export function formatPassage(verses: { chapter: number; verse: number; text: string; to?: number | null }[]): string {
  let prev = 0;
  return verses
    .map((v, i) => {
      const num = v.to ? `${v.verse}-${v.to}` : String(v.verse);
      const label = i > 0 && v.chapter !== prev ? `${v.chapter}:${num}` : num;
      prev = v.chapter;
      return `${label} ${v.text}`;
    })
    .join(" ");
}
