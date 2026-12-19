import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import NewsTabs from "@/components/NewsTabs";
import PageHeader from "@/components/PageHeader";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "중보기도제목" };
export const dynamic = "force-dynamic";

const PER_PAGE = 8;
type Row = { week_start: string; period: string; items: string[]; video_id: string | null };

/** 중보기도제목 — 주별, 최신 먼저. 등록교인(승인 성도)만 (RLS 로도 막힘) */
export default async function PrayersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { supabase, user, profile } = await getSession();
  const approved = profile?.status === "approved";
  const page = Math.max(1, Math.trunc(Number((await searchParams).page) || 1));
  let rows: Row[] = [];
  let total = 0;
  if (approved) {
    const { data, count } = await supabase
      .from("prayer_topics")
      .select("week_start, period, items, video_id", { count: "exact" })
      .order("week_start", { ascending: false })
      .range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
    rows = (data ?? []) as Row[];
    total = count ?? 0;
  }
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <>
      <PageHeader title="교회 소식" description="교회 공지사항과 주보, 중보기도제목, 그레이스 사진첩을 전해 드립니다." />
      <Container className="mt-5 max-w-3xl sm:mt-8">
        <NewsTabs active="prayers" />
        {!approved ? (
          <div className="mt-6 rounded-2xl bg-gray-50 px-5 py-8 text-center text-gray-600">
            <p>중보기도제목은 등록교인(승인된 성도)만 볼 수 있습니다.</p>
            {!user && (
              <Link href="/login?next=/news/prayers" className="mt-4 inline-block rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700">
                로그인
              </Link>
            )}
          </div>
        ) : (
          <>
            <p className="mt-4 text-sm text-gray-500">기도회에서 함께 드린 주간 기도제목입니다. 한 주 동안 이 제목들로 함께 기도해 주세요.</p>
            <ul className="mt-4 space-y-4">
              {rows.length === 0 && <li className="rounded-2xl bg-gray-50 px-5 py-8 text-center text-gray-500">아직 올라온 기도제목이 없습니다.</li>}
              {rows.map((r, i) => (
                <li key={r.week_start} className={`rounded-2xl border px-5 py-4 sm:px-6 ${page === 1 && i === 0 ? "border-brand-300 bg-brand-50/50" : "border-gray-200 bg-white"}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-bold text-brand-800">
                      금주의 기도제목 <span className="font-semibold text-gray-600">({r.period || r.week_start})</span>
                    </h2>
                    {r.video_id && (
                      <a href={`https://www.youtube.com/watch?v=${r.video_id}`} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-700 hover:underline">
                        기도회 영상 ↗
                      </a>
                    )}
                  </div>
                  <ol className="mt-2 space-y-1.5 text-gray-800">
                    {r.items.map((t, n) => (
                      <li key={n} className="flex gap-2 leading-7">
                        <span className="w-5 shrink-0 text-right font-semibold text-brand-600">{n + 1}.</span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <nav className="mt-6 flex flex-wrap justify-center gap-1 text-sm" aria-label="중보기도제목 페이지">
                {Array.from({ length: pages }, (_, k) => k + 1).map((n) => (
                  <Link
                    key={n}
                    href={`/news/prayers?page=${n}`}
                    aria-current={n === page ? "page" : undefined}
                    className={`min-w-8 rounded-md px-2 py-1 text-center font-medium ${n === page ? "bg-brand-600 text-white" : "text-gray-700 hover:bg-gray-100"}`}
                  >
                    {n}
                  </Link>
                ))}
              </nav>
            )}
          </>
        )}
      </Container>
    </>
  );
}
