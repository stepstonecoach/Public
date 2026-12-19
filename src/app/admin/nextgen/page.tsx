import Link from "next/link";
import Container from "@/components/Container";
import { NEXTGEN_COLUMNS, type NextGenCardRow } from "@/data/nextGen";
import { deleteNextGen } from "@/lib/actions/nextGen";
import { requireAdmin } from "@/lib/auth";
import NextGenForm from "./NextGenForm";

/** 관리자 — 설교 페이지 '다음세대와 함께' 카드 */
export default async function AdminNextGenPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const { data } = await supabase.from("next_gen_cards").select(NEXTGEN_COLUMNS).order("sermon_date", { ascending: false });
  const rows = (data ?? []) as NextGenCardRow[];
  const editing = sp.edit ? rows.find((r) => r.sermon_date === sp.edit) : undefined;

  return (
    <Container className="mt-8 max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900">다음세대와 함께</h1>
      <p className="mt-1 text-sm text-gray-500">
        주일 설교를 가정에서 자녀와 나누는 카드입니다. 설교 페이지의 주일 설교와 기도회 사이에 가장 최근 주일 카드가 먼저 보입니다.{" "}
        <Link href="/sermons#nextgen" className="text-brand-700 hover:underline">
          설교 페이지에서 보기 →
        </Link>
      </p>
      {sp.saved && <p className="mt-4 rounded-lg bg-leaf-100 px-4 py-3 text-sm text-leaf-700">{sp.saved === "deleted" ? "삭제했습니다." : "저장했습니다."}</p>}

      <h2 className="mt-6 mb-2 font-bold text-gray-800">{editing ? `${editing.sermon_date} 카드 고치기` : "새 카드"}</h2>
      <NextGenForm key={editing?.sermon_date ?? "new"} init={editing} />
      {editing && (
        <Link href="/admin/nextgen" className="mt-2 inline-block text-sm text-gray-500 hover:underline">
          새로 쓰기로 돌아가기
        </Link>
      )}

      <h2 className="mt-8 mb-2 font-bold text-gray-800">올라간 카드 {rows.length}편</h2>
      <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
        {rows.length === 0 && <li className="py-8 text-center text-sm text-gray-500">아직 없습니다.</li>}
        {rows.map((r) => (
          <li key={r.sermon_date} className="flex items-center gap-3 px-4 py-3 text-sm">
            <span className="w-24 shrink-0 font-semibold text-brand-700">{r.sermon_date}</span>
            <span className="min-w-0 flex-1 truncate text-gray-800">{r.sermon_title}</span>
            <Link href={`/admin/nextgen?edit=${r.sermon_date}`} className="shrink-0 text-brand-700 hover:underline">
              고치기
            </Link>
            <form action={deleteNextGen}>
              <input type="hidden" name="sermon_date" value={r.sermon_date} />
              <button className="shrink-0 text-xs text-gray-400 hover:text-red-600">삭제</button>
            </form>
          </li>
        ))}
      </ul>
    </Container>
  );
}
