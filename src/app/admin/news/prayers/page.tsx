import Link from "next/link";
import Container from "@/components/Container";
import { deletePrayerTopic } from "@/lib/actions/prayers";
import { requireAdmin } from "@/lib/auth";
import PrayerForm from "./PrayerForm";

type Row = { week_start: string; period: string; items: string[]; video_id: string | null };

/** 관리자 — 중보기도제목 (주별). 메뉴 교회 소식 › 중보기도제목 에 등록교인에게만 보임 */
export default async function AdminPrayersPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const { data } = await supabase.from("prayer_topics").select("week_start, period, items, video_id").order("week_start", { ascending: false });
  const rows = (data ?? []) as Row[];
  const editing = sp.edit ? rows.find((r) => r.week_start === sp.edit) : undefined;

  return (
    <Container className="mt-8 max-w-4xl">
      <Link href="/admin/news" className="text-sm text-gray-500 hover:text-brand-700">
        ← 교회 소식 관리
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-gray-900">중보기도제목</h1>
      <p className="mt-1 text-sm text-gray-500">주마다 기도회 영상 끝의 &apos;금주의 기도제목&apos;을 올립니다. 등록교인(승인된 성도)에게만 보입니다.</p>
      {sp.saved && <p className="mt-4 rounded-lg bg-leaf-100 px-4 py-3 text-sm text-leaf-700">{sp.saved === "deleted" ? "삭제했습니다." : "저장했습니다."}</p>}

      <h2 className="mt-6 mb-2 font-bold text-gray-800">{editing ? `${editing.period || editing.week_start} 고치기` : "새 기도제목"}</h2>
      <PrayerForm key={editing?.week_start ?? "new"} init={editing} />
      {editing && (
        <Link href="/admin/news/prayers" className="mt-2 inline-block text-sm text-gray-500 hover:underline">
          새로 쓰기로 돌아가기
        </Link>
      )}

      <h2 className="mt-8 mb-2 font-bold text-gray-800">올라간 기도제목 {rows.length}주</h2>
      <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
        {rows.length === 0 && <li className="py-8 text-center text-sm text-gray-500">아직 없습니다.</li>}
        {rows.map((r) => (
          <li key={r.week_start} className="flex items-center gap-3 px-4 py-3 text-sm">
            <span className="w-32 shrink-0 font-semibold text-brand-700">{r.period || r.week_start}</span>
            <span className="min-w-0 flex-1 truncate text-gray-700">{r.items[0]}</span>
            <span className="shrink-0 text-xs text-gray-400">{r.items.length}개</span>
            <Link href={`/admin/news/prayers?edit=${r.week_start}`} className="shrink-0 text-brand-700 hover:underline">
              고치기
            </Link>
            <form action={deletePrayerTopic}>
              <input type="hidden" name="week_start" value={r.week_start} />
              <button className="shrink-0 text-xs text-gray-400 hover:text-red-600">삭제</button>
            </form>
          </li>
        ))}
      </ul>
    </Container>
  );
}
