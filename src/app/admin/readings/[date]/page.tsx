import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { deleteReading } from "@/lib/actions/admin";
import { formatDate } from "@/lib/format";
import { addDays, isValidDate, kstIso } from "@/lib/meditations";
import type { Commentary, DailyReading } from "@/lib/types";
import { CommentaryForm, ReadingForm } from "./forms";

export default async function ReadingEditPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!isValidDate(date)) notFound();

  const { supabase } = await requireAdmin();
  const [{ data: r }, { data: c }] = await Promise.all([
    supabase.from("daily_readings").select("*").eq("reading_date", date).maybeSingle(),
    supabase.from("commentaries").select("*").eq("reading_date", date).maybeSingle(),
  ]);
  const reading = r as DailyReading | null;
  const commentary = c as Commentary | null;

  return (
    <Container className="mt-8 max-w-4xl">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/admin/readings?month=${date.slice(0, 7)}`} className="text-brand-600 hover:text-brand-800">
          ← 달력으로
        </Link>
        <div className="flex gap-1">
          <Link href={`/admin/readings/${addDays(date, -1)}`} className="rounded-md px-3 py-1.5 hover:bg-gray-100">
            ← 전날
          </Link>
          <Link href={`/admin/readings/${addDays(date, 1)}`} className="rounded-md px-3 py-1.5 hover:bg-gray-100">
            다음날 →
          </Link>
        </div>
      </div>

      <h1 className="mt-4 text-2xl font-bold text-gray-900">{formatDate(kstIso(date))}</h1>
      <Link href={`/meditation/${date}`} className="mt-1 inline-block text-sm text-brand-700 hover:underline">
        성도 화면에서 보기 →
      </Link>

      {/* key: 전날/다음날로 바뀌면 입력칸도 그 날 내용으로 새로 채움 */}
      <ReadingForm key={`r-${date}`} date={date} reading={reading} />
      <CommentaryForm key={`c-${date}`} date={date} body={commentary?.body ?? ""} />

      {reading && (
        <form action={deleteReading} className="mt-10 border-t border-gray-100 pt-6 text-right">
          <input type="hidden" name="reading_date" value={date} />
          <button className="text-sm text-red-600 hover:underline">이 날짜의 본문과 해설 삭제</button>
        </form>
      )}
    </Container>
  );
}
