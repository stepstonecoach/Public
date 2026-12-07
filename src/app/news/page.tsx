import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import NewsPager from "@/components/NewsPager";
import PageHeader from "@/components/PageHeader";
import { formatShortDate } from "@/lib/format";
import { kstIso } from "@/lib/meditations";
import { NEWS_PAGE_SIZE, getBulletins, getNotices } from "@/lib/news";

export const metadata: Metadata = { title: "소식" };
export const dynamic = "force-dynamic";

type Search = { tab?: string; page?: string };

export default async function NewsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const tab = sp.tab === "bulletin" ? "bulletin" : "notice";
  const page = Math.max(1, Math.trunc(Number(sp.page) || 1));

  return (
    <>
      <PageHeader title="소식" description="교회 공지사항과 주보를 전해 드립니다." />
      <Container className="mt-8 max-w-3xl">
        <div className="flex gap-2 border-b border-gray-200">
          {[
            ["notice", "공지사항"],
            ["bulletin", "주보"],
          ].map(([v, label]) => (
            <Link
              key={v}
              href={`/news?tab=${v}`}
              className={`-mb-px border-b-2 px-4 py-2.5 font-semibold ${tab === v ? "border-brand-600 text-brand-700" : "border-transparent text-gray-500 hover:text-gray-800"}`}
            >
              {label}
            </Link>
          ))}
        </div>
        {tab === "notice" ? <NoticeList page={page} /> : <BulletinList page={page} />}
      </Container>
    </>
  );
}

async function NoticeList({ page }: { page: number }) {
  const { items, total } = await getNotices(page);
  if (!items.length) return <p className="mt-8 rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">등록된 공지사항이 없습니다.</p>;
  return (
    <>
      <ul className="divide-y divide-gray-100">
        {items.map((n) => (
          <li key={n.id}>
            <Link href={`/news/notice/${n.id}`} className="flex items-center gap-3 px-1 py-3.5 hover:bg-gray-50">
              {n.pinned && <span className="shrink-0 rounded bg-accent-100 px-1.5 py-0.5 text-xs font-semibold text-accent-700">고정</span>}
              <span className="min-w-0 flex-1 truncate font-medium text-gray-900">{n.title}</span>
              <span className="shrink-0 text-sm text-gray-400">{formatShortDate(n.created_at)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <NewsPager page={page} pages={Math.ceil(total / NEWS_PAGE_SIZE)} href={(p) => `/news?tab=notice&page=${p}`} />
    </>
  );
}

async function BulletinList({ page }: { page: number }) {
  const { items, total } = await getBulletins(page);
  if (!items.length) return <p className="mt-8 rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">등록된 주보가 없습니다.</p>;
  return (
    <>
      <ul className="divide-y divide-gray-100">
        {items.map((b) => (
          <li key={b.id}>
            <Link href={`/news/bulletin/${b.id}`} className="flex items-center gap-3 px-1 py-3.5 hover:bg-gray-50">
              <span className="shrink-0 font-semibold text-brand-700">{formatShortDate(kstIso(b.bulletin_date))}</span>
              <span className="min-w-0 flex-1 truncate text-gray-900">{b.title || "주보"}</span>
              {b.files.length > 0 && <span className="shrink-0 text-xs text-gray-400">파일 {b.files.length}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <NewsPager page={page} pages={Math.ceil(total / NEWS_PAGE_SIZE)} href={(p) => `/news?tab=bulletin&page=${p}`} />
    </>
  );
}
