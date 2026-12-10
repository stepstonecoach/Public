import Link from "next/link";
import Container from "@/components/Container";
import SermonCard from "@/components/SermonCard";
import MeditationCard from "@/components/MeditationCard";
import TodayMeditationPopup from "@/components/TodayMeditationPopup";
import GraceCalendar from "@/components/GraceCalendar";
import NoticePopup from "@/components/NoticePopup";
import { church, currentMotto, mottoImages } from "@/data/church";
import { getVideos } from "@/lib/videos";

export const revalidate = 3600;

export default async function HomePage() {
  const [[sermon], [prayer]] = await Promise.all([getVideos("sermon", 1), getVideos("prayer", 1)]);
  const motto = currentMotto();
  const mottoImg = motto ? mottoImages[motto.year] : undefined;

  return (
    <>
      <TodayMeditationPopup />
      <NoticePopup />
      {/* 메인 배너 */}
      <section className="bg-gradient-to-br from-brand-800 to-brand-600 text-white">
        <Container className="py-4 sm:py-16">
          <div className="sm:flex sm:items-center sm:justify-between sm:gap-8">
            {/* 교회 이름은 헤더에 있으므로 생략. 휴대폰은 오른쪽에 두고 글은 왼쪽 정렬, PC는 왼쪽 */}
            <div className="ml-auto w-fit text-left sm:ml-0">
              <h1 className="text-[1.05rem] font-bold leading-[1.25] text-accent-300 sm:whitespace-nowrap sm:text-[1.6rem] sm:leading-tight">
                <span className="sr-only">{church.fullName} — </span>
                {/* 휴대폰: "하나님을 높이고 / 세상을 살리는 교회" 두 줄 */}
                {church.description.replace(/\s*(세상을)/, "\n$1").split("\n").map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br className="sm:hidden" />}
                    {i > 0 && <span className="hidden sm:inline"> </span>}
                    {line}
                  </span>
                ))}
              </h1>
              <div className="mt-1.5 space-y-0.5 text-[0.8rem] leading-snug text-brand-50 sm:mt-3 sm:text-base">
                {church.heroInfo.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2 sm:mt-6 sm:gap-3">
                <Link href="/guide#worship" className="rounded-lg bg-accent-500 px-3.5 py-1.5 text-sm font-semibold text-brand-900 hover:bg-accent-300 sm:px-5 sm:py-3 sm:text-base">
                  처음 오시는 분
                </Link>
                <Link href="/location" className="rounded-lg border border-white/40 px-3.5 py-1.5 text-sm font-semibold hover:bg-white/10 sm:px-5 sm:py-3 sm:text-base">
                  오시는 길
                </Link>
              </div>
            </div>
            {motto &&
              (mottoImg ? (
                // 표어 캘리그라피 — 휴대폰: 아래 가운데, PC: 오른쪽
                <figure className="mt-2 flex min-w-0 items-end justify-center gap-3 sm:mt-0">
                  <figcaption className="mb-1 text-xs font-semibold text-accent-300 sm:text-sm">{motto.year} 표어</figcaption>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mottoImg.light}
                    width={mottoImg.width}
                    height={mottoImg.height}
                    alt={`${motto.year} 표어 ${motto.text}`}
                    className="h-auto w-[15.6rem] min-w-0 max-w-full drop-shadow sm:w-72 lg:w-[26rem]"
                  />
                </figure>
              ) : (
                <p className="mt-3 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-white/10 px-3.5 py-1.5 text-brand-50 sm:mt-0 sm:px-4 sm:py-2">
                  <span className="text-sm font-semibold text-accent-300">{motto.year} 표어</span>
                  <span className="font-medium sm:text-lg">“{motto.text}”</span>
                </p>
              ))}
          </div>
        </Container>
      </section>

      {/* 오늘의 묵상 */}
      <Container className="mt-5 sm:mt-16">
        <div className="mb-3 flex items-end justify-between sm:mb-6">
          <h2 className="text-2xl font-bold text-gray-900">오늘의 묵상</h2>
          <Link href="/word" className="text-sm font-medium text-brand-600 hover:text-brand-800">전체 보기 →</Link>
        </div>
        <MeditationCard />
      </Container>

      {/* 최근 설교 · 기도회 */}
      <Container className="mt-10 sm:mt-16">
        <SectionTitle title="최근 설교" href="/sermons" />
        {sermon || prayer ? (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
            {sermon && <SermonCard video={sermon} label="주일 설교" href="/sermons#sermon" />}
            {prayer && <SermonCard video={prayer} label="기도회" href="/sermons#prayer" />}
          </div>
        ) : (
          <p className="text-gray-500">설교 영상을 불러오는 중입니다.</p>
        )}
      </Container>

      {/* 그레이스 달력 */}
      <Container className="mt-10 sm:mt-16">
        <h2 className="mb-3 text-2xl font-bold text-gray-900 sm:mb-6">그레이스 달력</h2>
        <GraceCalendar />
      </Container>
    </>
  );
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-3 flex items-end justify-between sm:mb-6">
      <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      <Link href={href} className="text-sm font-medium text-brand-600 hover:text-brand-800">
        전체 보기 →
      </Link>
    </div>
  );
}
