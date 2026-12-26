import Link from "next/link";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";
import { kstIso, todayKST } from "@/lib/meditations";
import { describeSchedule, isPopupDay } from "@/lib/popupSchedule";
import type { Bulletin, Notice, PhotoAlbum } from "@/lib/types";

const SAVED: Record<string, string> = { notice: "공지사항을 저장했습니다.", bulletin: "주보를 저장했습니다.", album: "사진첩을 저장했습니다.", deleted: "삭제했습니다." };
const ALBUM_PER_PAGE = 30;

export default async function AdminNewsPage({ searchParams }: { searchParams: Promise<{ tab?: string; saved?: string; page?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const tab = sp.tab === "bulletin" ? "bulletin" : sp.tab === "album" ? "album" : "notice";
  const page = Math.max(1, Math.trunc(Number(sp.page) || 1));
  const today = todayKST();

  const [n, b, a] = await Promise.all([
    supabase.from("notices").select("*").order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(100),
    supabase.from("bulletins").select("*").order("bulletin_date", { ascending: false }).limit(100),
    supabase
      .from("photo_albums")
      .select("id, title, album_date, members_only, photos", { count: "exact" })
      .order("album_date", { ascending: false })
      .order("old_num", { ascending: false, nullsFirst: true })
      .order("created_at", { ascending: false })
      .range((page - 1) * ALBUM_PER_PAGE, page * ALBUM_PER_PAGE - 1),
  ]);
  const albums = (a.data ?? []) as Pick<PhotoAlbum, "id" | "title" | "album_date" | "members_only" | "photos">[];
  const albumTotal = a.count ?? 0;
  const albumPages = Math.max(1, Math.ceil(albumTotal / ALBUM_PER_PAGE));
  const notices = (n.data ?? []) as Notice[];
  const bulletins = (b.data ?? []) as Bulletin[];
  const isPopupNow = (x: Notice) => isPopupDay(x, today);

  return (
    <Container className="mt-8 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">교회 소식 관리</h1>
          <p className="mt-1 text-sm text-gray-500">공지사항·주보·그레이스 사진첩은 메뉴 &apos;교회 소식&apos;에 보입니다. 팝업으로 지정한 공지는 첫 화면에 뜹니다.</p>
        </div>
        <Link
          href={tab === "notice" ? "/admin/news/notice/new" : tab === "bulletin" ? "/admin/news/bulletin/new" : "/admin/news/album/new"}
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          + {tab === "notice" ? "새 공지" : tab === "bulletin" ? "새 주보" : "새 사진첩"}
        </Link>
      </div>
      {sp.saved && SAVED[sp.saved] && <p className="mt-4 rounded-lg bg-leaf-100 px-4 py-3 text-sm text-leaf-700">{SAVED[sp.saved]}</p>}

      <div className="mt-5 flex gap-2 overflow-x-auto border-b border-gray-200">
        {[
          ["notice", `공지사항 ${notices.length}`],
          ["bulletin", `주보 ${bulletins.length}`],
          ["album", `그레이스 사진첩 ${albumTotal}`],
          ["prayers", "중보기도제목"],
          ["banners", "배너 팝업"],
        ].map(([v, label]) => (
          <Link
            key={v}
            href={v === "prayers" ? "/admin/news/prayers" : v === "banners" ? "/admin/news/banners" : `/admin/news?tab=${v}`}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === v ? "border-brand-600 text-brand-700" : "border-transparent text-gray-500"}`}
          >
            {label}
          </Link>
        ))}
      </div>

      {tab === "album" ? (
        <>
          <ul className="divide-y divide-gray-100">
            {albums.length === 0 && <li className="py-8 text-center text-sm text-gray-500">사진첩이 없습니다.</li>}
            {albums.map((x) => (
              <li key={x.id}>
                <Link href={`/admin/news/album/${x.id}`} className="flex items-center gap-3 px-1 py-3 hover:bg-gray-50">
                  <span className="shrink-0 font-semibold text-brand-700">{formatShortDate(kstIso(x.album_date))}</span>
                  {x.members_only && <span className="shrink-0 rounded bg-leaf-100 px-1.5 py-0.5 text-xs font-semibold text-leaf-700">새가족</span>}
                  <span className="min-w-0 flex-1 truncate text-gray-900">{x.title}</span>
                  <span className="shrink-0 text-xs text-gray-400">사진 {x.photos.length}</span>
                </Link>
              </li>
            ))}
          </ul>
          {albumPages > 1 && (
            <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="사진첩 페이지">
              {page > 1 ? <Link href={`/admin/news?tab=album&page=${page - 1}`} className="rounded px-2 py-1 text-brand-700 hover:bg-gray-100">‹ 이전</Link> : <span className="px-2 py-1 text-gray-300">‹ 이전</span>}
              <span className="text-gray-500">{page} / {albumPages}</span>
              {page < albumPages ? <Link href={`/admin/news?tab=album&page=${page + 1}`} className="rounded px-2 py-1 text-brand-700 hover:bg-gray-100">다음 ›</Link> : <span className="px-2 py-1 text-gray-300">다음 ›</span>}
            </nav>
          )}
        </>
      ) : tab === "notice" ? (
        <ul className="divide-y divide-gray-100">
          {notices.length === 0 && <li className="py-8 text-center text-sm text-gray-500">공지사항이 없습니다.</li>}
          {notices.map((x) => (
            <li key={x.id}>
              <Link href={`/admin/news/notice/${x.id}`} className="flex items-center gap-2 px-1 py-3 hover:bg-gray-50">
                {x.pinned && <span className="rounded bg-accent-100 px-1.5 py-0.5 text-xs font-semibold text-accent-700">고정</span>}
                {isPopupNow(x) && <span className="rounded bg-brand-50 px-1.5 py-0.5 text-xs font-semibold text-brand-700">오늘 팝업</span>}
                <span className="min-w-0 flex-1 truncate font-medium text-gray-900">
                  {x.title}
                  {x.popup && <span className="ml-2 text-xs font-normal text-gray-500">팝업 {describeSchedule(x)}</span>}
                </span>
                <span className="shrink-0 text-sm text-gray-400">{formatShortDate(x.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-gray-100">
          {bulletins.length === 0 && <li className="py-8 text-center text-sm text-gray-500">주보가 없습니다.</li>}
          {bulletins.map((x) => (
            <li key={x.id}>
              <Link href={`/admin/news/bulletin/${x.id}`} className="flex items-center gap-3 px-1 py-3 hover:bg-gray-50">
                <span className="shrink-0 font-semibold text-brand-700">{formatShortDate(kstIso(x.bulletin_date))}</span>
                <span className="min-w-0 flex-1 truncate text-gray-900">{x.title || "주보"}</span>
                <span className="shrink-0 text-xs text-gray-400">파일 {x.files.length}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
