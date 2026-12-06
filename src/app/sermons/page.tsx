import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import SermonCard from "@/components/SermonCard";
import { church } from "@/data/church";
import { getSermons, groupByMonth } from "@/lib/youtube";
import { monthLabel } from "@/lib/format";

export const metadata: Metadata = { title: "설교" };
export const revalidate = 3600; // 1시간마다 유튜브 목록 갱신

export default async function SermonsPage() {
  const sermons = await getSermons(); // 2025년 1월 이후, 최신순
  const groups = groupByMonth(sermons, monthLabel);

  return (
    <>
      <PageHeader title="설교" description="2025년 1월부터의 설교 영상입니다. 최신 설교가 먼저 표시됩니다." />
      <Container className="mt-12">
        {groups.length === 0 ? (
          <p className="text-gray-500">
            설교 영상을 불러오지 못했습니다.{" "}
            <a href={church.youtubeUrl} className="text-brand-600 underline" target="_blank" rel="noopener noreferrer">
              유튜브 채널
            </a>
            에서 보실 수 있습니다.
          </p>
        ) : (
          <div className="space-y-14">
            {groups.map((g) => (
              <section key={g.month}>
                <h2 className="mb-5 flex items-baseline gap-3 border-b border-gray-100 pb-2 text-xl font-bold text-gray-900">
                  {g.month}
                  <span className="text-sm font-normal text-gray-400">{g.items.length}편</span>
                </h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((s) => (
                    <SermonCard key={s.id} sermon={s} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
