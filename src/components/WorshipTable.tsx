import { church } from "@/data/church";

/** 예배 시간표 — 예배안내·그레이스 가이드 공용 (휴대폰은 카드, 넓은 화면은 표) */
export default function WorshipTable() {
  const dash = (s?: string) => s || "-";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  // 아직 시작 전인 예배: "2027년 1월부터"
  const upcoming = (startsOn?: string) =>
    startsOn && today < startsOn ? (
      <span className="ml-1.5 whitespace-nowrap rounded bg-leaf-100 px-1.5 py-0.5 text-xs font-semibold text-leaf-700">
        {Number(startsOn.slice(0, 4))}년 {Number(startsOn.slice(5, 7))}월부터
      </span>
    ) : null;
  return (
    <>
      <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 md:hidden">
        {church.worship.map((w) => (
          <li key={w.name} className="px-3.5 py-2">
            <p className="flex flex-wrap items-baseline justify-between gap-x-2">
              <span className="font-semibold text-brand-800">
                {w.name}
                {upcoming(w.startsOn)}
                {w.note && <span className="block text-xs font-normal text-gray-500">{w.note}</span>}
              </span>
              <span className="text-sm text-gray-700">
                {w.day} {w.time}
              </span>
            </p>
            <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-gray-500">
              {w.place}
              {w.broadcast && <span className="rounded bg-accent-100 px-1 text-accent-700">{w.broadcast}</span>}
              {w.replay && <span className="rounded bg-brand-50 px-1 text-brand-700">다시보기</span>}
            </p>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-xl border border-gray-100 md:block">
        <table className="w-full text-left">
          <thead className="bg-brand-700 text-white">
            <tr>
              {["예배", "요일", "시간", "송출 여부", "다시보기", "장소"].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {church.worship.map((w) => (
              <tr key={w.name} className="hover:bg-brand-50">
                <td className="px-4 py-3.5 font-medium text-gray-900">
                  {w.name}
                  {upcoming(w.startsOn)}
                  {w.note && <span className="block text-xs font-normal text-gray-500">{w.note}</span>}
                </td>
                <td className="px-4 py-3.5 text-gray-700">{w.day}</td>
                <td className="px-4 py-3.5 text-gray-700">{w.time}</td>
                <td className="px-4 py-3.5 text-gray-700">{dash(w.broadcast)}</td>
                <td className="px-4 py-3.5 text-gray-700">{dash(w.replay)}</td>
                <td className="px-4 py-3.5 text-gray-700">{w.place}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
