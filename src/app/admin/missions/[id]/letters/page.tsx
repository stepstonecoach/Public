import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { deleteLetter } from "@/lib/actions/letters";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getLettersWithUrls } from "@/lib/letters";
import { kstIso, todayKST } from "@/lib/meditations";
import { isUuid } from "@/lib/news";
import LetterForm from "./LetterForm";

export default async function AdminLettersPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { data: mission } = await supabase.from("missions").select("id, name").eq("id", id).maybeSingle();
  if (!mission) notFound();
  const letters = await getLettersWithUrls(supabase, id);

  return (
    <Container className="mt-8 max-w-3xl">
      <Link href="/admin/missions" className="text-sm text-gray-500 hover:text-brand-700">
        ← 선교기도제목
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-gray-900">{mission.name as string} 기도편지</h1>
      <p className="mt-1 text-sm text-gray-500">
        승인된 성도만 &apos;교회 소식 › 협력선교사 › 기도편지 보러가기&apos;에서 볼 수 있습니다. NAS &apos;선교편지/{mission.name as string}&apos; 폴더에 넣은 편지는 토요일 오전에 자동으로 올라옵니다.
      </p>

      <div className="mt-5">
        <LetterForm missionId={id} today={todayKST()} />
      </div>

      <h2 className="mt-8 font-bold text-gray-900">올라간 기도편지 {letters.length}</h2>
      {letters.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">아직 없습니다.</p>
      ) : (
        <ul className="mt-2 divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
          {letters.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
              <span className="font-semibold text-brand-700">{formatDate(kstIso(l.letter_date))}</span>
              <span className="min-w-0 flex-1 truncate text-gray-900">
                {l.title || "기도편지"}
                {l.source_key && <span className="ml-2 rounded bg-gray-100 px-1.5 text-xs text-gray-500">NAS</span>}
              </span>
              {l.urls.map((u, i) =>
                u ? (
                  <a key={i} href={u} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
                    열기{l.urls.length > 1 ? ` ${i + 1}` : ""}
                  </a>
                ) : null,
              )}
              <details className="relative">
                <summary className="cursor-pointer list-none rounded px-2 py-1 text-red-600 hover:bg-red-50">삭제</summary>
                <form action={deleteLetter} className="absolute right-0 z-10 mt-1 w-56 rounded-xl border border-red-100 bg-white p-3 shadow-lg">
                  <input type="hidden" name="id" value={l.id} />
                  <input type="hidden" name="mission_id" value={id} />
                  <p className="text-gray-700">이 편지를 삭제할까요? 되돌릴 수 없습니다.</p>
                  <button className="mt-2 w-full rounded-lg bg-red-600 py-1.5 font-semibold text-white">삭제</button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
