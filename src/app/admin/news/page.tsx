import Link from "next/link";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";
import { kstIso, todayKST } from "@/lib/meditations";
import { describeSchedule, isPopupDay } from "@/lib/popupSchedule";
import type { Bulletin, Notice } from "@/lib/types";

const SAVED: Record<string, string> = { notice: "공지사항을 저장했습니다.", bulletin: "주보를 저장했습니다.", deleted: "삭제했습니다." };

export default async function AdminNewsPage({ searchParams }: { searchParams: Promise<{ tab?: string; saved?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const tab = sp.tab === "bulletin" ? "bulletin" : "notice";
  const today = todayKST();

  const [n, b] = await Promise.all([
    supabase.from("notices").select("*").order("pinned", { ascending: false }).order("created_at", { ascending: false }).limit(100),
    supabase.from("bulletins").select("*").order("bulletin_date", { ascending: false }).limit(100),
  ]);
  const notices = (n.data ?? []) as Notice[];
  const bulletins = (b.data ?? []) as Bulletin[];
  const isPopupNow = (x: Notice) => isPopupDay(x, today);

  return (
    <Container className="mt-8 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">소식 관리</h1>
          <p className="mt-1 text-sm text-gray-500">공지사항과 주보는 메뉴 &apos;소식&apos;에 보입니다. 팝업으로 지정한 공지는 첫 화면에 뜹니다.</p>
        </div>
        <Link
          href={tab === "notice" ? "/admin/news/notice/new" : "/admin/news/bulletin/new"}
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          + {tab === "notice" ? "새 공지" : "새 주보"}
        </Link>
      </div>
      {sp.saved && SAVED[sp.saved] && <p className="mt-4 rounded-lg bg-leaf-100 px-4 py-3 text-sm text-leaf-700">{SAVED[sp.saved]}</p>}

      <div className="mt-5 flex gap-2 border-b border-gray-200">
        {[
          ["notice", `공지사항 ${notices.length}`],
          ["bulletin", `주보 ${bulletins.length}`],
        ].map(([v, label]) => (
          <Link
            key={v}
            href={`/admin/news?tab=${v}`}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === v ? "border-brand-600 text-brand-700" : "border-transparent text-gray-500"}`}
          >
            {label}
          </Link>
        ))}
      </div>

      {tab === "notice" ? (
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
