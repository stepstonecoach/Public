import { linesOf, type NextGenCardRow, type NextGenLine } from "@/data/nextGen";


/** 제목 끝 글자에 받침이 있으면 '을', 없으면 '를' */
function eulReul(t: string) {
  const c = t.trim().slice(-1).charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 ? "을" : "를";
  return "을(를)";
}

/** 생활 속 네 순간 아이콘 (일어날 때·앉았을 때·길을 갈 때·누웠을 때 — 신 6:7) */
function Icon({ name }: { name: NextGenLine["icon"] }) {
  const common = { width: 28, height: 28, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "wake":
      return (
        <svg {...common}>
          <circle cx="12" cy="13" r="7" />
          <path d="M12 9.5V13l2.5 1.5M5 4 2.5 6.5M19 4l2.5 2.5" />
        </svg>
      );
    case "meal":
      return (
        <svg {...common}>
          <path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11M17 3c-1.7 1-2.5 3-2.5 6 0 1.5 1 2.5 2.5 2.5V21" />
        </svg>
      );
    case "road":
      return (
        <svg {...common}>
          <path d="M12 3v18M12 5h6l2 2.5-2 2.5h-6M12 12H6l-2 2.5L6 17h6" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
        </svg>
      );
  }
}

/** 설교 페이지 '다음세대와 함께' — 가장 최근 주일 카드 하나만 (지난 카드 목록은 두지 않음, 내용: DB next_gen_cards) */
export default function NextGenCard({ id, cards }: { id: string; cards: NextGenCardRow[] }) {
  const g = cards[0];
  if (!g) return null; // 아직 카드가 없으면 칸을 보이지 않음
  const [y, m, d] = g.sermon_date.split("-");
  return (
    <section id={id} className="scroll-mt-20" aria-labelledby={`${id}-title`}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="text-xl font-bold text-gray-900">
          다음세대와 함께
        </h2>
        
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* 주제 · 요절 */}
        <div className="space-y-1.5 px-5 py-4 text-sm leading-6 sm:px-6">
          <p className="text-xs font-semibold text-accent-700">
            {y}. {Number(m)}. {Number(d)} 주일 설교 「{g.sermon_title}」{eulReul(g.sermon_title)} 자녀와 함께 나눠요
          </p>
          <p>
            <span className="mr-1.5 font-bold text-brand-800">주제</span>
            <span className="text-gray-800">{g.theme}</span> <span className="text-gray-500">({g.theme_ref})</span>
          </p>
          <p>
            <span className="mr-1.5 font-bold text-brand-800">요절</span>
            <span className="text-gray-800">{g.verse}</span> <span className="text-gray-500">({g.verse_ref})</span>
          </p>
        </div>

        {/* 매일 매일 자녀를 축복하세요 */}
        <div className="bg-brand-50/70 px-3 pb-3 pt-2.5 sm:px-4">
          <p className="mb-2 px-1 text-xs font-bold text-brand-800">매일 매일 자녀를 축복하세요!</p>
          <ul className="space-y-2">
            {linesOf(g).map((l) => (
              <li key={l.when} className="flex overflow-hidden rounded-lg bg-white">
                <div className="flex w-[5.5rem] shrink-0 flex-col items-center justify-center gap-1 bg-brand-600 px-2 py-3 text-white sm:w-28 sm:flex-row sm:gap-1.5">
                  <Icon name={l.icon} />
                  <span className="text-sm font-bold">{l.when}</span>
                </div>
                <div className="min-w-0 flex-1 px-3 py-2.5 sm:px-4">
                  <p className="text-[0.7rem] leading-4 text-brand-700">{l.guide}</p>
                  <p className="mt-1 font-medium leading-6 text-gray-900">“{l.text}”</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

    </section>
  );
}
