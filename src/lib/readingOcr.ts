/**
 * 매일성경 묵상 계획표(달력) 스크린샷 → 날짜별 본문 범위
 * 글자 인식(OCR) 결과의 단어 위치를 이용해 달력 칸을 나눕니다.
 *   - 큰 숫자(1~31) = 날짜, 그 아래 같은 칸의 글자 = 본문 범위 (예: 이사야 / 50:4 - 51:8)
 */

export type OcrWord = { text: string; x0: number; y0: number; x1: number; y1: number };
export type ParsedDay = { day: number; reference: string };

/** "이사야 50:4 - 51:8" → "이사야 50:4-51:8" */
export function normalizeReference(s: string): string {
  return s
    .replace(/[~〜∼ㅡ—–‐-]/g, "-")
    .replace(/\s*-\s*/g, "-")
    .replace(/\s*:\s*/g, ":")
    .replace(/-{2,}/g, "-")
    // '-'가 인식되지 않아 "50:4 51:8"처럼 띄어져 있으면 이어 줌
    .replace(/(\d+:\d+)\s+(?=\d+:\d+)/g, "$1-")
    .replace(/^-+|-+$/g, "")
    .replace(/\s+/g, " ")
    // 끝에 책 이름이 다시 붙은 "이사야 48:12-이사야 48:22" → "이사야 48:12-48:22"
    .replace(/^([가-힣0-9]+)\s*(\d+:\d+)-\1\s*(?=\d)/, "$1 $2-")
    // 같은 장이면 끝 장 번호 생략: "이사야 48:12-48:22" → "이사야 48:12-22"
    .replace(/(\d+):(\d+)-\1:(\d+)/, "$1:$2-$3")
    .trim();
}

export function parseCalendarWords(words: OcrWord[]): ParsedDay[] {
  const clean = words.map((w) => ({ ...w, text: w.text.trim() })).filter((w) => w.text);
  if (!clean.length) return [];

  // 1) 날짜 후보: 1~31 숫자 하나로 된 단어 중 글자가 큰 것
  const numeric = clean.filter((w) => /^\d{1,2}$/.test(w.text) && +w.text >= 1 && +w.text <= 31);
  if (!numeric.length) return [];
  const heights = numeric.map((w) => w.y1 - w.y0).sort((a, b) => a - b);
  const tall = heights[Math.floor(heights.length * 0.75)] ?? heights[heights.length - 1];
  const days = numeric.filter((w) => w.y1 - w.y0 >= tall * 0.75);

  // 2) 줄(행) 나누기: 날짜의 y 위치가 비슷하면 같은 줄
  const sorted = [...days].sort((a, b) => a.y0 - b.y0);
  const rows: (typeof days)[] = [];
  for (const d of sorted) {
    const last = rows[rows.length - 1];
    if (last && Math.abs(last[0].y0 - d.y0) < tall) last.push(d);
    else rows.push([d]);
  }
  rows.forEach((r) => r.sort((a, b) => a.x0 - b.x0));

  // 칸 너비: 같은 줄 날짜 사이 간격의 중앙값
  const gaps = rows.flatMap((r) => r.slice(1).map((d, i) => d.x0 - r[i].x0)).sort((a, b) => a - b);
  const colW = gaps.length ? gaps[Math.floor(gaps.length / 2)] : Infinity;
  const rowGaps = rows.slice(1).map((r, i) => r[0].y0 - rows[i][0].y0).sort((a, b) => a - b);
  const rowH = rowGaps.length ? rowGaps[Math.floor(rowGaps.length / 2)] : Infinity;

  const dayWords = new Set(days);
  const others = clean.filter((w) => !dayWords.has(w));
  const result: ParsedDay[] = [];

  rows.forEach((row, ri) => {
    const nextRowY = rows[ri + 1]?.[0].y0 ?? row[0].y0 + rowH;
    row.forEach((d) => {
      const left = d.x0 - colW * 0.15;
      const right = d.x0 + colW * 0.85;
      const inCell = others
        .filter((w) => {
          const cx = (w.x0 + w.x1) / 2;
          return w.y0 >= d.y1 - 2 && w.y0 < nextRowY - 2 && cx >= left && cx < right;
        })
        // 같은 줄(세로 중심이 가까움)은 왼쪽부터, 아니면 위부터 — 작은 '-'도 제자리에
        .sort((a, b) => {
          const ca = (a.y0 + a.y1) / 2;
          const cb = (b.y0 + b.y1) / 2;
          return Math.abs(ca - cb) < 10 ? a.x0 - b.x0 : ca - cb;
        });
      const reference = normalizeReference(inCell.map((w) => w.text).join(" "));
      // 성경 이름 + 장 번호가 있어야 본문으로 인정
      if (/[가-힣]/.test(reference) && /\d/.test(reference)) result.push({ day: +d.text, reference });
    });
  });

  return result.sort((a, b) => a.day - b.day);
}
