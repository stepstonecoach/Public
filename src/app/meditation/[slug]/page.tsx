import type { Metadata } from "next";
import Link from "next/link";
import ScriptureText from "@/components/ScriptureText";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import CommentaryButton from "@/components/CommentaryButton";
import MeditateButton from "@/components/MeditateButton";
import MeditationNotes from "@/components/MeditationNotes";
import { requireApproved } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { addDays, isValidDate, kstIso, todayKST } from "@/lib/meditations";
import type { Commentary, DailyReading, Meditation } from "@/lib/types";

export const metadata: Metadata = { title: "매일묵상" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export default async function MeditationPage({ params }: Props) {
  const { slug: date } = await params;
  if (!isValidDate(date)) notFound();

  const { supabase, user } = await requireApproved(`/meditation/${date}`);

  const [readingRes, commentaryRes, notesRes, sharedRes] = await Promise.all([
    supabase.from("daily_readings").select("*").eq("reading_date", date).maybeSingle(),
    supabase.from("commentaries").select("*").eq("reading_date", date).maybeSingle(),
    supabase
      .from("meditations")
      .select("*")
      .eq("user_id", user.id)
      .eq("meditation_date", date)
      .order("created_at", { ascending: false }),
    supabase.rpc("shared_meditations", { p_date: date, p_limit: 1, p_offset: 0 }),
  ]);
  const sharedCount = Number((sharedRes.data as { total: number }[] | null)?.[0]?.total ?? 0);
  const reading = readingRes.data as DailyReading | null;
  const commentary = commentaryRes.data as Commentary | null;
  const notes = (notesRes.data ?? []) as Meditation[];

  const today = todayKST();

  return (
    <Container className="mt-8 max-w-3xl">
      {/* 날짜 이동 */}
      <nav className="flex items-center justify-between gap-2 text-sm" aria-label="날짜 이동">
        <Link href={`/meditation/${addDays(date, -1)}`} className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100">
          ← 전날
        </Link>
        <div className="flex items-center gap-2">
          {date !== today && (
            <Link href={`/meditation/${today}`} className="rounded-full bg-brand-50 px-3 py-1 font-medium text-brand-700">
              오늘
            </Link>
          )}
          <Link href="/meditation/my" className="rounded-full px-3 py-1 text-gray-600 hover:bg-gray-100">
            내 묵상 노트
          </Link>
          <Link href="/meditation/shared" className="rounded-full px-3 py-1 text-gray-600 hover:bg-gray-100">
            은혜 나눔
          </Link>
        </div>
        <Link href={`/meditation/${addDays(date, 1)}`} className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100">
          다음날 →
        </Link>
      </nav>

      {/* 본문 */}
      <header className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <time dateTime={date} className="text-sm font-medium text-accent-700">
            {formatDate(kstIso(date))}
          </time>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
            {reading?.reference || "본문이 아직 등록되지 않았습니다"}
          </h1>
          {reading?.title && <p className="mt-1 text-gray-600">{reading.title}</p>}
        </div>
        {/* 날짜가 바뀌면 새 버튼으로 (열린 창이 닫히고 그 날의 해설만 보임) */}
        <CommentaryButton
          key={date}
          commentary={commentary?.body?.trim() || null}
          dateLabel={formatDate(kstIso(date))}
          reference={reading?.reference ?? ""}
        />
      </header>

      <section aria-label="성경 본문" className="mt-6">
        {reading?.scripture ? (
          <div className="rounded-2xl bg-brand-50/60 px-5 py-6 sm:px-8">
            <ScriptureText text={reading.scripture} fontSize={17} />
          </div>
        ) : (
          <p className="rounded-2xl bg-gray-50 px-5 py-6 text-gray-500">본문 내용이 아직 준비되지 않았습니다.</p>
        )}
        <p className="mt-2 text-right text-xs text-gray-400">
          성경 본문: 개역개정 · 읽기표: 성서유니온 매일성경
        </p>
      </section>

      {/* 나의 묵상 */}
      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">나의 묵상</h2>
            <p className="mt-1 text-sm text-gray-500">기본은 나만 보기이며, 원하면 성도들과 은혜를 나눌 수 있습니다.</p>
          </div>
          <MeditateButton date={date} passage={reading?.reference ?? ""} />
        </div>
        <div className="mt-5">
          <MeditationNotes items={notes} emptyText="이 날짜에 기록한 묵상이 아직 없습니다." />
        </div>
        {sharedCount > 0 && (
          <Link
            href={`/meditation/shared?date=${date}`}
            className="mt-4 flex items-center justify-between rounded-xl bg-leaf-100 px-4 py-3 text-sm font-medium text-leaf-700 hover:brightness-95"
          >
            <span>이 날 성도들이 나눈 묵상 {sharedCount}편</span>
            <span>보기 →</span>
          </Link>
        )}
      </section>
    </Container>
  );
}
