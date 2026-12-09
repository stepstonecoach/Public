/**
 * 성경 본문 표시 — 절이 끊기지 않고 한 문단으로 이어지며, 절 번호는 초록색
 * 본문("1 처녀 딸 ... 2 맷돌을 ... 51:1 ...")에서 차례로 나오는 숫자를 절 번호로 봄 (장이 바뀌면 "장:절")
 * 첫 줄이 "이사야 47:1-15 개역개정"처럼 본문 범위 안내면 따로 작게 표시
 */
type Part = { verse: string | null; text: string };

function splitVerses(body: string): Part[] {
  const parts: Part[] = [];
  const tokens = body.split(/(\s+)/);
  let expected: number | null = null;
  let current: Part = { verse: null, text: "" };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    // 절 번호: "5" · 합쳐진 절 "18-19" · 장이 바뀌는 첫 절 "51:1"
    const m = t.match(/^(?:(\d{1,3}):)?(\d{1,3})(?:-(\d{1,3}))?$/);
    const atStart = i === 0 || /^\s+$/.test(tokens[i - 1] ?? "");
    if (m && atStart) {
      const chapterMark = !!m[1];
      const n = Number(m[2]);
      const last = Number(m[3] ?? m[2]);
      // 첫 절은 아무 숫자나, 장 표시는 언제나, 그다음부터는 이어지는 숫자(한두 절 빠져도 허용)만 절 번호로
      const ok = chapterMark || (expected === null ? parts.length === 0 && !current.text.trim() : n >= expected && n <= expected + 2);
      if (ok) {
        if (current.verse !== null || current.text.trim()) parts.push(current);
        current = { verse: t, text: "" };
        expected = last + 1;
        i++; // 숫자 뒤 공백 건너뜀
        continue;
      }
    }
    current.text += t;
  }
  if (current.verse !== null || current.text.trim()) parts.push(current);
  return parts.map((p) => ({ ...p, text: p.text.replace(/\s+/g, " ").trim() }));
}

export default function ScriptureText({ text, fontSize }: { text: string; fontSize?: number }) {
  const lines = text.replace(/\r\n/g, "\n").trim().split("\n");
  // 첫 줄이 "책 장:절" 형태의 안내이고 그 뒤에 본문이 있으면 머리말로
  const head = lines.length > 1 && /\d+:\d+/.test(lines[0]) && !/^\s*\d+\s/.test(lines[0]) ? lines.shift()!.trim() : "";
  const parts = splitVerses(lines.join(" "));

  return (
    <div className="text-gray-800" style={fontSize ? { fontSize } : undefined}>
      {head && <p className="mb-2 text-[0.85em] font-semibold text-brand-800">{head}</p>}
      <p className="leading-8">
        {parts.map((p, i) => (
          <span key={i}>
            {p.verse && <span className="mr-1.5 font-semibold text-leaf-700">{p.verse}</span>}
            {p.text}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}
