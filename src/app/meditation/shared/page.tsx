import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import { requireApproved } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { isValidDate, kstIso } from "@/lib/meditations";
import MeditationComments from "@/components/MeditationComments";
import type { MeditationComment, SharedMeditation } from "@/lib/types";

export const metadata: Metadata = { title: "은혜 나눔" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 5;

type Search = { page?: string; date?: string };

export default async function SharedMeditationsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const date = sp.date && isValidDate(sp.date) ? sp.date : "";
  const qs = new URLSearchParams();
  if (date) qs.set("date", date);
  if (sp.page) qs.set("page", sp.page);
  const { supabase } = await requireApproved(`/meditation/shared${qs.toString() ? `?${qs}` : ""}`);

  const requested = Math.max(1, Math.trunc(Number(sp.page) || 1));
  const fetchPage = async (p: number) => {
    const { data } = await supabase.rpc("shared_meditations", {
      p_date: date || null,
      p_limit: PAGE_SIZE,
      p_offset: (p - 1) * PAGE_SIZE,
    });
    return (data ?? []) as SharedMeditation[];
  };

  let page = requested;
  let items = await fetchPage(page);
  // 없는 페이지 번호로 들어오면 첫 페이지로
  if (items.length === 0 && page > 1) {
    page = 1;
    items = await fetchPage(1);
  }
  const total = Number(items[0]?.total ?? 0);

  // 이 페이지 묵상들의 댓글
  const commentsBy = new Map<string, MeditationComment[]>();
  if (items.length) {
    const { data: cs } = await supabase.rpc("shared_meditation_comments", { p_ids: items.map((m) => m.id) });
    for (const c of (cs ?? []) as MeditationComment[]) commentsBy.set(c.meditation_id, [...(commentsBy.get(c.meditation_id) ?? []), c]);
  }
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // 같은 날짜끼리 묶기
  const groups: [string, SharedMeditation[]][] = [];
  for (const m of items) {
    const last = groups[groups.length - 1];
    if (last && last[0] === m.meditation_date) last[1].push(m);
    else groups.push([m.meditation_date, [m]]);
  }

  const href = (p: number) => {
    const q = new URLSearchParams();
    if (date) q.set("date", date);
    if (p > 1) q.set("page", String(p));
    return `/meditation/shared${q.toString() ? `?${q}` : ""}`;
  };

  // 페이지 번호는 최대 10개씩 보여 줌
  const start = Math.floor((page - 1) / 10) * 10 + 1;
  const numbers = Array.from({ length: Math.min(10, pages - start + 1) }, (_, i) => start + i);

  return (
    <Container className="mt-8 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">은혜 나눔</h1>
          <p className="mt-1 text-sm text-gray-500">성도들이 함께 보기로 선택한 묵상입니다. 로그인한 성도만 볼 수 있습니다.</p>
        </div>
        <div className="flex gap-2 text-sm">
          <Link href="/meditation" className="rounded-full px-3 py-1 text-gray-600 hover:bg-gray-100">
            오늘의 본문
          </Link>
          <Link href="/meditation/my" className="rounded-full px-3 py-1 text-gray-600 hover:bg-gray-100">
            내 묵상 노트
          </Link>
        </div>
      </div>

      {/* 날짜로 찾기 */}
      <form method="get" className="mt-5 flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 px-4 py-3 text-sm">
        <label htmlFor="date" className="font-medium text-gray-700">
          날짜로 보기
        </label>
        <input
          id="date"
          type="date"
          name="date"
          defaultValue={date}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-gray-900"
        />
        <button className="rounded-lg bg-brand-600 px-3 py-1.5 font-semibold text-white hover:bg-brand-700">보기</button>
        {date && (
          <Link href="/meditation/shared" className="rounded-lg px-3 py-1.5 text-gray-600 hover:bg-white">
            전체 날짜
          </Link>
        )}
        <span className="ml-auto text-gray-500">{total}편</span>
      </form>

      {items.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">
          {date ? "이 날짜에 나눈 묵상이 아직 없습니다." : "아직 나눈 묵상이 없습니다. 묵상을 기록할 때 '성도들과 은혜 나누기'를 켜면 이곳에 보입니다."}
        </p>
      ) : (
        <div className="mt-6 space-y-8">
          {groups.map(([day, list]) => (
            <section key={day}>
              <h2 className="mb-3 flex items-center justify-between gap-2 border-b border-gray-100 pb-2">
                <time dateTime={day} className="text-base font-bold text-gray-900">
                  {formatDate(kstIso(day))}
                </time>
                <Link href={`/meditation/${day}`} className="text-sm text-brand-700 hover:underline">
                  이 날의 본문 →
                </Link>
              </h2>
              <ul className="space-y-4">
                {list.map((m) => (
                  <li key={m.id} className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-brand-800">{m.passage_title || "본문"}</p>
                      <p className="text-sm text-gray-500">
                        {m.author_name} 성도
                        {m.mine && <span className="ml-1.5 rounded bg-brand-50 px-1.5 py-0.5 text-xs text-brand-700">내 글</span>}
                      </p>
                    </div>
                    <p className="mt-3 whitespace-pre-line leading-7 text-gray-800">{m.content}</p>
                    {m.prayer && (
                      <div className="mt-4 rounded-xl bg-accent-100/60 px-4 py-3">
                        <p className="text-xs font-semibold text-accent-700">오늘의 기도</p>
                        <p className="mt-1 whitespace-pre-line text-gray-800">{m.prayer}</p>
                      </div>
                    )}
                    <MeditationComments meditationId={m.id} comments={commentsBy.get(m.id) ?? []} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* 숫자 탭 */}
      {pages > 1 && (
        <nav className="mt-8 flex flex-wrap items-center justify-center gap-1 text-sm" aria-label="페이지">
          {start > 1 && (
            <Link href={href(start - 1)} className="rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100">
              ‹ 이전
            </Link>
          )}
          {numbers.map((n) => (
            <Link
              key={n}
              href={href(n)}
              aria-current={n === page ? "page" : undefined}
              className={`min-w-9 rounded-md px-3 py-2 text-center font-medium ${
                n === page ? "bg-brand-600 text-white" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {n}
            </Link>
          ))}
          {start + 10 <= pages && (
            <Link href={href(start + 10)} className="rounded-md px-3 py-2 text-gray-600 hover:bg-gray-100">
              다음 ›
            </Link>
          )}
        </nav>
      )}
    </Container>
  );
}
