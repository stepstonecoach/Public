import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { deleteBulletin } from "@/lib/actions/news";
import { requireAdmin } from "@/lib/auth";
import { addDays, todayKST } from "@/lib/meditations";
import { isUuid } from "@/lib/news";
import type { Bulletin } from "@/lib/types";
import { BulletinForm } from "../../forms";

export default async function AdminBulletinPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  let bulletin: Bulletin | null = null;
  if (id !== "new") {
    if (!isUuid(id)) notFound();
    const { data } = await supabase.from("bulletins").select("*").eq("id", id).maybeSingle();
    bulletin = data as Bulletin | null;
    if (!bulletin) notFound();
  }
  // 새 주보는 다가오는(또는 오늘) 주일로
  const today = todayKST();
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
  const nextSunday = addDays(today, (7 - dow) % 7);

  return (
    <Container className="mt-8 max-w-3xl">
      <Link href="/admin/news?tab=bulletin" className="text-sm text-gray-500 hover:text-brand-700">
        ← 교회 소식 관리
      </Link>
      <div className="mt-3 mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{bulletin ? "주보 수정" : "새 주보"}</h1>
        {bulletin && (
          <details className="relative">
            <summary className="cursor-pointer list-none rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">삭제</summary>
            <form action={deleteBulletin} className="absolute right-0 z-10 mt-1 w-60 rounded-xl border border-red-100 bg-white p-3 text-sm shadow-lg">
              <input type="hidden" name="id" value={bulletin.id} />
              <p className="text-gray-700">주보와 첨부 파일을 모두 삭제할까요? 되돌릴 수 없습니다.</p>
              <button className="mt-2 w-full rounded-lg bg-red-600 py-2 font-semibold text-white">삭제</button>
            </form>
          </details>
        )}
      </div>
      <BulletinForm bulletin={bulletin} defaultDate={nextSunday} />
    </Container>
  );
}
