import Link from "next/link";
import Container from "@/components/Container";
import SermonCard from "@/components/SermonCard";
import MeditationCard from "@/components/MeditationCard";
import TodayMeditationPopup from "@/components/TodayMeditationPopup";
import GraceCalendar from "@/components/GraceCalendar";
import NoticePopup from "@/components/NoticePopup";
import InstallAppButton from "@/components/InstallAppButton";
import OpenTodayWordButton from "@/components/OpenTodayWordButton";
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
        <Container className="py-8 sm:py-20 lg:grid lg:grid-cols-[auto_1fr] lg:items-center lg:gap-12">
          <div>
          <p className="text-sm font-medium tracking-wide text-accent-300">{church.fullName}</p>
          <h1 className="mt-2 text-[1.75rem] font-bold leading-tight sm:mt-3 sm:text-5xl">{church.description}</h1>
          {motto &&
            (mottoImg ? (
              // 표어 캘리그라피 (휴대폰: 제목 아래, PC: 왼쪽에 크게)
              <figure className="mt-3 flex items-end gap-3 sm:mt-5 lg:hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mottoImg.light} width={mottoImg.width} height={mottoImg.height} alt={`${motto.year} 표어 ${motto.text}`} className="h-auto w-44 drop-shadow sm:w-64" />
                <figcaption className="mb-1 text-xs font-semibold text-accent-300">{motto.year} 표어</figcaption>
              </figure>
            ) : (
              <p className="mt-3 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-white/10 px-3.5 py-1.5 text-brand-50 sm:mt-6 sm:px-4 sm:py-2">
                <span className="text-sm font-semibold text-accent-300">{motto.year} 표어</span>
                <span className="font-medium sm:text-lg">“{motto.text}”</span>
              </p>
            ))}
          <div className="mt-4 flex flex-wrap gap-2 sm:mt-8 sm:gap-3">
            <Link href="/guide#worship" className="rounded-lg bg-accent-500 px-4 py-2 text-sm font-semibold text-brand-900 hover:bg-accent-300 sm:px-5 sm:py-3 sm:text-base">
              예배 안내
            </Link>
            <Link href="/location" className="rounded-lg border border-white/40 px-4 py-2 text-sm font-semibold hover:bg-white/10 sm:px-5 sm:py-3 sm:text-base">
              오시는 길
            </Link>
            <InstallAppButton variant="hero" />
          </div>
          </div>
          {motto && mottoImg && (
            <figure className="hidden lg:order-first lg:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mottoImg.light} width={mottoImg.width} height={mottoImg.height} alt={`${motto.year} 표어 ${motto.text}`} className="h-auto w-[26rem] drop-shadow-lg xl:w-[30rem]" />
              <figcaption className="mt-1 text-sm font-semibold text-accent-300">{motto.year} 표어</figcaption>
            </figure>
          )}
        </Container>
      </section>

      {/* 오늘의 묵상 */}
      <Container className="mt-8 sm:mt-16">
        <div className="mb-4 flex items-end justify-between sm:mb-6">
          <h2 className="text-2xl font-bold text-gray-900">오늘의 묵상</h2>
          <OpenTodayWordButton className="text-sm font-medium text-brand-600 hover:text-brand-800">전체 보기 →</OpenTodayWordButton>
        </div>
        <MeditationCard />
      </Container>

      {/* 최근 설교 · 기도회 */}
      <Container className="mt-16">
        <SectionTitle title="최근 설교" href="/sermons" />
        {sermon || prayer ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {sermon && <SermonCard video={sermon} label="주일 설교" href="/sermons#sermon" />}
            {prayer && <SermonCard video={prayer} label="기도회" href="/sermons#prayer" />}
          </div>
        ) : (
          <p className="text-gray-500">설교 영상을 불러오는 중입니다.</p>
        )}
      </Container>

      {/* 그레이스 달력 */}
      <Container className="mt-16">
        <h2 className="mb-6 text-2xl font-bold text-gray-900">그레이스 달력</h2>
        <GraceCalendar />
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
