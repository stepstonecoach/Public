import Link from "next/link";
import Container from "@/components/Container";
import SermonCard from "@/components/SermonCard";
import MeditationCard from "@/components/MeditationCard";
import TodayMeditationPopup from "@/components/TodayMeditationPopup";
import { church, currentMotto } from "@/data/church";
import { getSermons } from "@/lib/youtube";

export const revalidate = 3600;

export default async function HomePage() {
  const sermons = await getSermons();
  const latestSermons = sermons.slice(0, 3);
  const motto = currentMotto();

  return (
    <>
      <TodayMeditationPopup motto={motto} />
      {/* 메인 배너 */}
      <section className="bg-gradient-to-br from-brand-800 to-brand-600 text-white">
        <Container className="py-20 sm:py-28">
          <p className="text-sm font-medium tracking-wide text-accent-300">{church.fullName}</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">{church.description}</h1>
          {motto && (
            <p className="mt-6 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-white/10 px-4 py-2 text-brand-50">
              <span className="text-sm font-semibold text-accent-300">{motto.year} 표어</span>
              <span className="text-lg font-medium">“{motto.text}”</span>
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/worship" className="rounded-lg bg-accent-500 px-5 py-3 font-semibold text-brand-900 hover:bg-accent-300">
              예배 안내
            </Link>
            <Link href="/location" className="rounded-lg border border-white/40 px-5 py-3 font-semibold hover:bg-white/10">
              오시는 길
            </Link>
          </div>
        </Container>
      </section>

      {/* 오늘의 묵상 */}
      <Container className="mt-16">
        <SectionTitle title="오늘의 묵상" href="/meditation" />
        <MeditationCard />
      </Container>

      {/* 최근 설교 */}
      <Container className="mt-16">
        <SectionTitle title="최근 설교" href="/sermons" />
        {latestSermons.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestSermons.map((s) => (
              <SermonCard key={s.id} sermon={s} />
            ))}
          </div>
        ) : (
          <p className="text-gray-500">설교 영상을 불러오는 중이거나 아직 설정되지 않았습니다.</p>
        )}
      </Container>

      {/* 예배 시간 요약 */}
      <Container className="mt-16">
        <SectionTitle title="예배 시간" href="/worship" />
        <ul className="grid rounded-2xl bg-brand-50 px-4 py-2 sm:grid-cols-2 sm:gap-x-8 sm:px-6">
          {church.worship.map((w) => (
            <li key={w.name} className="flex items-baseline gap-3 border-b border-brand-100 py-2 text-sm last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0">
              <span className="w-28 shrink-0 font-semibold text-brand-800">{w.name}</span>
              <span className="text-gray-700">
                {w.day} {w.time}
                <span className="ml-1 text-xs text-gray-500">· {w.place}</span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-6 flex items-end justify-between">
      <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      <Link href={href} className="text-sm font-medium text-brand-600 hover:text-brand-800">
        전체 보기 →
      </Link>
    </div>
  );
}
