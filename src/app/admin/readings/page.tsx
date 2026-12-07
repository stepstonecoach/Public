import Link from "next/link";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { daysInMonth, kstIso, shiftMonth, todayKST } from "@/lib/meditations";
import { church } from "@/data/church";
import ImportForm from "./ImportForm";

type Row = { reading_date: string; reference: string; scripture: string | null };

export default async function ReadingsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: m } = await searchParams;
  const today = todayKST();
  const month = m && /^\d{4}-\d{2}$/.test(m) ? m : today.slice(0, 7);
  const days = daysInMonth(month);

  const { supabase } = await requireAdmin();
  const [{ data: readings }, { data: comments }] = await Promise.all([
    supabase.from("daily_readings").select("reading_date, reference, scripture").gte("reading_date", days[0]).lte("reading_date", days[days.length - 1]),
    supabase.from("commentaries").select("reading_date").gte("reading_date", days[0]).lte("reading_date", days[days.length - 1]),
  ]);
  const byDate = new Map(((readings ?? []) as Row[]).map((r) => [r.reading_date, r]));
  const hasComment = new Set((comments ?? []).map((c) => c.reading_date as string));

  const [y, mm] = month.split("-");

  return (
    <Container className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">본문·해설 관리</h1>
          <p className="mt-1 text-sm text-gray-500">
            날짜를 눌러 본문(개역개정)과 본문 해설을 입력하세요. 아래에서 묵상 계획표 사진과 한 달치 엑셀로 한꺼번에 넣을 수도 있습니다. 계획표는{" "}
            <a href={church.suUrl} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">
              성서유니온 매일성경
            </a>
            을 참고합니다.
          </p>
        </div>
        <div className="flex items-center gap-1 text-sm">
          <Link href={`/admin/readings?month=${shiftMonth(month, -1)}`} className="rounded-md px-3 py-1.5 hover:bg-gray-100">
            ←
          </Link>
          <span className="px-2 font-semibold text-gray-900">
            {y}년 {Number(mm)}월
          </span>
          <Link href={`/admin/readings?month=${shiftMonth(month, 1)}`} className="rounded-md px-3 py-1.5 hover:bg-gray-100">
            →
          </Link>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-gray-200">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-4 py-3 font-semibold">날짜</th>
              <th className="px-4 py-3 font-semibold">본문 범위</th>
              <th className="px-4 py-3 font-semibold">본문 내용</th>
              <th className="px-4 py-3 font-semibold">해설</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {days.map((d) => {
              const r = byDate.get(d);
              return (
                <tr key={d} className={d === today ? "bg-accent-100/40" : "hover:bg-brand-50/40"}>
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/readings/${d}`} className="font-medium text-brand-700 hover:underline">
                      {formatDate(kstIso(d)).replace(/^\d{4}년 /, "")}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-gray-800">{r?.reference || <span className="text-gray-300">—</span>}</td>
                  <td className="px-4 py-2.5">
                    {r?.scripture ? <Done /> : <Missing />}
                  </td>
                  <td className="px-4 py-2.5">{hasComment.has(d) ? <Done /> : <Missing />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ImportForm month={month} />
    </Container>
  );
}

const Done = () => <span className="rounded-full bg-leaf-100 px-2 py-0.5 text-xs font-medium text-leaf-700">입력됨</span>;
const Missing = () => <span className="text-xs text-gray-400">미입력</span>;
