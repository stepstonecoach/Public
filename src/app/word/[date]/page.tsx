import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import ScriptureText from "@/components/ScriptureText";
import SharedMeditationList from "@/components/SharedMeditationList";
import MeditateButton from "@/components/MeditateButton";
import { getSession } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { addDays, isValidDate, kstIso, todayKST } from "@/lib/meditations";
import DatePicker from "./DatePicker";

export const metadata: Metadata = { title: "오늘의 말씀 묵상" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ date: string }> };

/**
 * 홈 '오늘의 묵상' [전체 보기]
 * 날짜를 앞뒤로 옮기며 그 날의 본문 · 성도들의 은혜 나눔 · 해설을 봄
 * PC: 왼쪽 본문 / 오른쪽 나눔 + 해설, 휴대폰: 본문 → 나눔 → 해설
 */
export default async function WordPage({ params }: Props) {
  const { date } = await params;
  if (!isValidDate(date)) notFound();
  const today = todayKST();

  const { supabase, user, profile } = await getSession();
  const [{ data: r }, { data: c }] = await Promise.all([
    supabase.from("daily_readings").select("reference, title, scripture").eq("reading_date", date).maybeSingle(),
    supabase.from("commentaries").select("body").eq("reading_date", date).maybeSingle(),
  ]);
  const reading = r as { reference: string; title: string | null; scripture: string | null } | null;
  const commentary = (c as { body: string } | null)?.body?.trim() || null;

  const member = !user ? "guest" : !profile?.privacy_agreed_at ? "registry" : profile.status !== "approved" ? "pending" : "approved";
  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  const canNext = next <= today;

  return (
    <Container className="mt-6 sm:mt-8">
      {/* 날짜 이동 */}
      <nav className="flex items-center justify-between gap-2 text-sm" aria-label="날짜 이동">
        <Link href={`/word/${prev}`} className="rounded-lg px-3 py-2 font-medium text-gray-600 hover:bg-gray-100">
          ← 전날
        </Link>
        <div className="flex items-center gap-2">
          <DatePicker date={date} max={today} />
          {date !== today && (
            <Link href={`/word/${today}`} className="rounded-full bg-brand-50 px-3 py-1.5 font-medium text-brand-700">
              오늘
            </Link>
          )}
        </div>
        {canNext ? (
          <Link href={`/word/${next}`} className="rounded-lg px-3 py-2 font-medium text-gray-600 hover:bg-gray-100">
            다음날 →
          </Link>
        ) : (
          <span className="rounded-lg px-3 py-2 text-gray-300" aria-disabled>
            다음날 →
          </span>
        )}
      </nav>

      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-8">
        {/* 왼쪽: 성경 본문 */}
        <section aria-label="성경 본문" className="lg:sticky lg:top-20 lg:self-start">
          <header className="border-b border-gray-100 pb-4">
            <time dateTime={date} className="text-sm font-medium text-accent-700">
              {formatDate(kstIso(date))}
            </time>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">{reading?.reference || "본문이 아직 등록되지 않았습니다"}</h1>
            {reading?.title && <p className="mt-1 text-gray-600">{reading.title}</p>}
          </header>
          {reading?.scripture?.trim() ? (
            <div className="mt-4 rounded-2xl bg-brand-50/60 px-5 py-6 sm:px-7 lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto">
              <ScriptureText text={reading.scripture} fontSize={17} />
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-gray-50 px-5 py-6 text-gray-500">본문 내용이 아직 준비되지 않았습니다.</p>
          )}
          <p className="mt-2 text-right text-xs text-gray-400">성경 본문: 개역개정</p>
        </section>

        {/* 오른쪽: 은혜 나눔 + 해설 */}
        <div className="space-y-6">
          <section aria-label="성도들의 은혜 나눔" className="rounded-2xl border border-gray-200 bg-white">
            {member === "approved" ? (
              <>
                <SharedMeditationList date={date} />
                <div className="border-t border-gray-100 px-4 py-3">
                  <MeditateButton
                    date={date}
                    passage={reading?.reference ?? ""}
                    label={date === today ? "오늘의 묵상 기록하기" : "이 날의 묵상 기록하기"}
                    className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
                  />
                </div>
              </>
            ) : (
              <div className="p-4">
                <h2 className="font-bold text-gray-900">성도들의 은혜 나눔</h2>
                <MemberGuide member={member} date={date} />
              </div>
            )}
          </section>

          <section aria-label="본문 해설" className="rounded-2xl bg-leaf-100/60 px-5 py-5">
            <h2 className="font-bold text-leaf-700">본문 해설</h2>
            {commentary ? (
              <p className="mt-2 whitespace-pre-line leading-7 text-gray-800">{commentary}</p>
            ) : (
              <p className="mt-2 text-sm text-gray-500">이 날의 해설이 아직 등록되지 않았습니다.</p>
            )}
          </section>
        </div>
      </div>
    </Container>
  );
}

function MemberGuide({ member, date }: { member: "guest" | "registry" | "pending"; date: string }) {
  if (member === "pending") {
    return <p className="mt-2 text-sm leading-6 text-gray-600">가입 승인을 기다리고 있습니다. 승인되면 성도들이 나눈 묵상을 볼 수 있습니다.</p>;
  }
  if (member === "registry") {
    return (
      <div className="mt-2 space-y-3 text-sm text-gray-600">
        <p>교적카드를 작성하고 승인을 받으면 성도들이 나눈 묵상을 볼 수 있습니다.</p>
        <Link href="/signup" className="block rounded-xl bg-brand-600 px-5 py-3 text-center font-bold text-white hover:bg-brand-700">
          교적카드 작성하기
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-2 space-y-3 text-sm text-gray-600">
      <p className="leading-6">로그인하면 이 날 성도들이 나눈 묵상을 볼 수 있습니다.</p>
      <div className="grid grid-cols-2 gap-2">
        <Link href={`/login?next=/word/${date}`} className="rounded-xl bg-brand-600 px-4 py-3 text-center font-bold text-white hover:bg-brand-700">
          로그인
        </Link>
        <Link href="/signup" className="rounded-xl border border-brand-200 px-4 py-3 text-center font-semibold text-brand-700 hover:bg-brand-50">
          회원가입
        </Link>
      </div>
    </div>
  );
}
