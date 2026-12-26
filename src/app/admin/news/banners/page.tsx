import Link from "next/link";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { deleteBanner } from "@/lib/actions/banners";
import { BANNER_THEMES, type BannerRow } from "@/components/BannerCard";
import { todayKST } from "@/lib/meditations";
import BannerForm from "./BannerForm";

type Row = BannerRow & { active: boolean; created_at: string };

/** 관리자 — 배너 팝업 (송구영신·성탄 등). 첫 화면에서 '오늘의 말씀' 팝업보다 먼저 보임 */
export default async function AdminBannersPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const { data } = await supabase.from("banners").select("*").order("created_at", { ascending: false }).limit(50);
  const rows = (data ?? []) as Row[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) : undefined;
  const today = todayKST();
  const showing = (r: Row) => r.active && (!r.start_date || r.start_date <= today) && (!r.end_date || today <= r.end_date);

  return (
    <Container className="mt-8 max-w-5xl">
      <Link href="/admin/news" className="text-sm text-gray-500 hover:text-brand-700">
        ← 교회 소식 관리
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-gray-900">배너 팝업</h1>
      <p className="mt-1 text-sm text-gray-500">송구영신·성탄 같은 절기 안내를 첫 화면 팝업으로 띄웁니다. &apos;오늘의 말씀&apos; 팝업보다 먼저 보이고, 정한 기간에만 뜹니다.</p>
      {sp.saved && <p className="mt-4 rounded-lg bg-leaf-100 px-4 py-3 text-sm text-leaf-700">{sp.saved === "deleted" ? "삭제했습니다." : "저장했습니다."}</p>}

      <h2 className="mb-2 mt-6 font-bold text-gray-800">{editing ? `「${editing.title}」 고치기` : "새 배너"}</h2>
      <BannerForm key={editing?.id ?? "new"} init={editing} />
      {editing && (
        <Link href="/admin/news/banners" className="mt-2 inline-block text-sm text-gray-500 hover:underline">
          새로 만들기로 돌아가기
        </Link>
      )}

      <h2 className="mb-2 mt-8 font-bold text-gray-800">만든 배너 {rows.length}개</h2>
      <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
        {rows.length === 0 && <li className="py-8 text-center text-sm text-gray-500">아직 없습니다.</li>}
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
            <span className="h-5 w-5 shrink-0 rounded-full border-2" style={{ background: BANNER_THEMES[r.theme]?.bg, borderColor: BANNER_THEMES[r.theme]?.accent }} aria-hidden />
            <span className="min-w-0 flex-1 truncate font-semibold text-gray-900">{r.title}</span>
            <span className="text-gray-500">
              {r.start_date || "바로"} ~ {r.end_date || "계속"}
            </span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${showing(r) ? "bg-leaf-100 text-leaf-700" : "bg-gray-100 text-gray-500"}`}>
              {showing(r) ? "지금 보임" : r.active ? "기간 밖" : "꺼 둠"}
            </span>
            <Link href={`/admin/news/banners?edit=${r.id}`} className="rounded-md px-2 py-1 text-brand-700 hover:bg-brand-50">
              고치기
            </Link>
            <form action={deleteBanner}>
              <input type="hidden" name="id" value={r.id} />
              <button className="rounded-md px-2 py-1 text-red-600 hover:bg-red-50">삭제</button>
            </form>
          </li>
        ))}
      </ul>
    </Container>
  );
}
