import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import NextGenCard from "@/components/NextGenCard";
import VideoSection from "@/components/VideoSection";
import { church } from "@/data/church";
import { getVideos } from "@/lib/videos";
import { NEXTGEN_COLUMNS, type NextGenCardRow } from "@/data/nextGen";
import { createPublicClient } from "@/lib/supabase/public";

async function getNextGenCards(): Promise<NextGenCardRow[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data } = await supabase.from("next_gen_cards").select(NEXTGEN_COLUMNS).order("sermon_date", { ascending: false }).limit(200);
  return (data ?? []) as NextGenCardRow[];
}

export const metadata: Metadata = { title: "설교" };
export const revalidate = 600; // 새 영상은 자동 동기화 때 바로 반영, 그 밖에도 10분마다 새로 읽음

export default async function SermonsPage() {
  const [sermons, prayers, specials, nextGen] = await Promise.all([getVideos("sermon"), getVideos("prayer"), getVideos("special"), getNextGenCards()]);

  return (
    <>
      <PageHeader title="설교" description="2025년 1월부터의 주일 설교와 기도회, 절기·특별 영상입니다. 최신 영상이 먼저 보입니다." />
      <Container className="mt-8 sm:mt-12">
        <nav className="mb-6 flex gap-2 text-sm lg:hidden" aria-label="바로가기">
          <a href="#sermon" className="rounded-full bg-brand-50 px-3 py-1.5 font-medium text-brand-700">
            주일 설교
          </a>
          {nextGen.length > 0 && <a href="#nextgen" className="rounded-full bg-leaf-100 px-3 py-1.5 font-medium text-leaf-700">
            다음세대와 함께
          </a>}
          <a href="#prayer" className="rounded-full bg-accent-100 px-3 py-1.5 font-medium text-accent-700">
            기도회
          </a>
          {specials.length > 0 && (
            <a href="#special" className="rounded-full bg-gray-100 px-3 py-1.5 font-medium text-gray-700">
              절기·특별
            </a>
          )}
        </nav>
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-10">
          <VideoSection id="sermon" title="주일 설교" videos={sermons} />
          {/* 휴대폰: 주일 설교 → 다음세대와 함께 → 기도회 / PC: 오른쪽 칸 위에 카드, 아래 기도회 */}
          <div className="space-y-12 lg:space-y-10">
            <NextGenCard id="nextgen" cards={nextGen} />
            <VideoSection id="prayer" title="기도회" videos={prayers} />
          </div>
        </div>
        {specials.length > 0 && (
          <div className="mt-12 grid gap-12 lg:mt-14 lg:grid-cols-2 lg:gap-10">
            <VideoSection id="special" title="절기·특별 영상" videos={specials} />
          </div>
        )}
        <p className="mt-10 text-center text-sm text-gray-500">
          모든 영상은{" "}
          <a href={church.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
            그레이스교회 유튜브 채널
          </a>
          에서도 보실 수 있습니다.
        </p>
      </Container>
    </>
  );
}
