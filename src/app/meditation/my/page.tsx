import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import { requireApproved } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { kstIso } from "@/lib/meditations";
import type { Journal } from "@/lib/types";

export const metadata: Metadata = { title: "내 묵상" };
export const dynamic = "force-dynamic";

export default async function MyJournalsPage() {
  const { supabase, user } = await requireApproved("/meditation/my");
  const { data } = await supabase
    .from("journals")
    .select("*")
    .eq("user_id", user.id)
    .neq("body", "")
    .order("reading_date", { ascending: false })
    .limit(365);
  const journals = (data ?? []) as Journal[];

  // 본문 표시용
  const dates = journals.map((j) => j.reading_date);
  const { data: readings } = dates.length
    ? await supabase.from("daily_readings").select("reading_date, reference").in("reading_date", dates)
    : { data: [] as { reading_date: string; reference: string }[] };
  const refByDate = new Map((readings ?? []).map((r) => [r.reading_date as string, r.reference as string]));

  return (
    <Container className="mt-10 max-w-3xl">
      <div className="flex items-end justify-between">
        <h1 className="text-2xl font-bold text-gray-900">내 묵상 모아보기</h1>
        <Link href="/meditation" className="text-sm font-medium text-brand-700 hover:underline">
          오늘 묵상하기 →
        </Link>
      </div>

      {journals.length === 0 ? (
        <p className="mt-8 text-gray-500">아직 기록한 묵상이 없습니다.</p>
      ) : (
        <ul className="mt-8 space-y-3">
          {journals.map((j) => (
            <li key={j.id}>
              <Link
                href={`/meditation/${j.reading_date}`}
                className="block rounded-xl border border-gray-100 p-5 shadow-sm transition hover:border-brand-200 hover:shadow-md"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-gray-500">{formatDate(kstIso(j.reading_date))}</span>
                  {refByDate.get(j.reading_date) && (
                    <span className="rounded-full bg-accent-100 px-2 py-0.5 font-medium text-accent-700">
                      {refByDate.get(j.reading_date)}
                    </span>
                  )}
                </div>
                <p className="mt-2 line-clamp-3 whitespace-pre-line text-gray-700">{j.body}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
