import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import NewsPager from "@/components/NewsPager";
import PageHeader from "@/components/PageHeader";
import { formatShortDate } from "@/lib/format";
import { ALBUM_PAGE_SIZE, getAlbums } from "@/lib/albums";
import { BULLETIN_PAGE_SIZE, NEWS_PAGE_SIZE, bulletinFileUrl, getBulletins, getNotices } from "@/lib/news";

export const metadata: Metadata = { title: "교회 소식" };
export const dynamic = "force-dynamic";

type Search = { tab?: string; page?: string };

export default async function NewsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const tab = sp.tab === "bulletin" ? "bulletin" : sp.tab === "album" ? "album" : "notice";
  const page = Math.max(1, Math.trunc(Number(sp.page) || 1));

  return (
    <>
      <PageHeader title="교회 소식" description="교회 공지사항과 주보, 그레이스 사진첩을 전해 드립니다." />
      <Container className={`mt-8 ${tab === "notice" ? "max-w-3xl" : "max-w-5xl"}`}>
        <div className="flex gap-2 border-b border-gray-200">
          {[
            ["notice", "공지사항"],
            ["bulletin", "주보"],
            ["album", "그레이스 사진첩"],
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
        {tab === "notice" ? <NoticeList page={page} /> : tab === "bulletin" ? <BulletinList page={page} /> : <AlbumList page={page} />}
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
      {/* 갤러리 — 주보 첫 면 미리보기 + 제목 + 주일 날짜 */}
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {items.map((b) => {
          const cover = b.thumb_path ?? b.files.find((f) => f.type.startsWith("image/"))?.path ?? null;
          return (
            <li key={b.id}>
              <Link href={`/news/bulletin/${b.id}`} className="group block overflow-hidden rounded-xl border border-gray-200 bg-white hover:border-brand-300 hover:shadow-md">
                <div className="aspect-[4/3] overflow-hidden border-b border-gray-100 bg-gray-50">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={bulletinFileUrl(cover)} alt="" loading="lazy" className="h-full w-full object-cover object-top transition-transform group-hover:scale-[1.02]" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-3xl text-gray-300">📄</div>
                  )}
                </div>
                <div className="px-3 py-2.5">
                  <p className="truncate font-semibold text-gray-900">{b.title || "주보"}</p>
                  <p className="mt-0.5 text-sm text-gray-500">{b.bulletin_date.replaceAll("-", ".")}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <NewsPager page={page} pages={Math.ceil(total / BULLETIN_PAGE_SIZE)} href={(p) => `/news?tab=bulletin&page=${p}`} />
    </>
  );
}

async function AlbumList({ page }: { page: number }) {
  const { items, total } = await getAlbums(page);
  if (!items.length) return <p className="mt-8 rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">등록된 사진이 없습니다.</p>;
  return (
    <>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {items.map((a) => (
          <li key={a.id}>
            <Link href={`/news/album/${a.id}`} className="group block overflow-hidden rounded-xl border border-gray-200 bg-white hover:border-brand-300 hover:shadow-md">
              <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                {a.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-[1.03]" />
                ) : (
                  <div className="flex h-full items-center justify-center text-3xl text-gray-300">📷</div>
                )}
                {a.count > 1 && <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-xs text-white">{a.count}장</span>}
                {a.members_only && <span className="absolute left-1.5 top-1.5 rounded-md bg-leaf-500 px-1.5 py-0.5 text-xs font-semibold text-white">새가족</span>}
              </div>
              <div className="px-3 py-2.5">
                <p className="truncate font-semibold text-gray-900">{a.title}</p>
                <p className="mt-0.5 text-sm text-gray-500">{a.album_date.replaceAll("-", ".")}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <NewsPager page={page} pages={Math.ceil(total / ALBUM_PAGE_SIZE)} href={(p) => `/news?tab=album&page=${p}`} />
    </>
  );
}
