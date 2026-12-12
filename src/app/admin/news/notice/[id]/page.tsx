import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { deleteNotice } from "@/lib/actions/news";
import { requireAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/news";
import type { Notice } from "@/lib/types";
import { NoticeForm } from "../../forms";

export default async function AdminNoticePage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  let notice: Notice | null = null;
  if (id !== "new") {
    if (!isUuid(id)) notFound();
    const { data } = await supabase.from("notices").select("*").eq("id", id).maybeSingle();
    notice = data as Notice | null;
    if (!notice) notFound();
  }
  return (
    <Container className="mt-8 max-w-3xl">
      <Link href="/admin/news" className="text-sm text-gray-500 hover:text-brand-700">
        ← 교회 소식 관리
      </Link>
      <div className="mt-3 mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{notice ? "공지 수정" : "새 공지"}</h1>
        {notice && (
          <details className="relative">
            <summary className="cursor-pointer list-none rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">삭제</summary>
            <form action={deleteNotice} className="absolute right-0 z-10 mt-1 w-56 rounded-xl border border-red-100 bg-white p-3 text-sm shadow-lg">
              <input type="hidden" name="id" value={notice.id} />
              <p className="text-gray-700">이 공지를 삭제할까요? 되돌릴 수 없습니다.</p>
              <button className="mt-2 w-full rounded-lg bg-red-600 py-2 font-semibold text-white">삭제</button>
            </form>
          </details>
        )}
      </div>
      <NoticeForm notice={notice} />
    </Container>
  );
}
