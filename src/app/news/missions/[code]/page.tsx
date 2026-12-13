import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { missionaries } from "@/data/missions";
import { getSession } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getLettersWithUrls } from "@/lib/letters";
import { kstIso } from "@/lib/meditations";

export const metadata: Metadata = { title: "기도편지" };
export const dynamic = "force-dynamic";

/** 협력선교사 기도편지 — 승인된 성도만 (편지·파일 모두 RLS 로 보호) */
export default async function MissionLettersPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const old: Record<string, string> = { TU: "GE", F: "FR", C: "KH" }; // 예전 주소
  if (old[code]) redirect(`/news/missions/${old[code]}`);
  const m = missionaries.find((x) => x.code === code);
  if (!m) notFound();

  const { supabase, user, profile } = await getSession();
  const approved = profile?.status === "approved";
  const isAdmin = approved && profile?.role === "admin";
  let letters: Awaited<ReturnType<typeof getLettersWithUrls>> = [];
  let missionId: string | null = null;
  if (approved) {
    const { data: mission } = await supabase.from("missions").select("id").eq("code", code).maybeSingle();
    if (mission) {
      missionId = mission.id as string;
      letters = await getLettersWithUrls(supabase, missionId);
    }
  }

  return (
    <>
      <PageHeader compact title="기도편지" description={`${m.region} | ${m.names}`} />
      <Container className="mt-6 max-w-3xl sm:mt-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/news/missions" className="text-sm text-gray-500 hover:text-brand-700">
            ← 협력선교사
          </Link>
          {/* 관리자: NAS 없이 바로 올리기 */}
          {isAdmin && missionId && (
            <Link
              href={`/admin/missions/${missionId}/letters`}
              className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-brand-700"
            >
              + 기도편지 올리기
            </Link>
          )}
        </div>

        {!approved ? (
          <div className="mt-4 rounded-2xl bg-gray-50 px-5 py-8 text-center text-gray-600">
            <p>기도편지는 승인된 성도만 볼 수 있습니다.</p>
            {!user && (
              <Link href={`/login?next=/news/missions/${code}`} className="mt-4 inline-block rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700">
                로그인
              </Link>
            )}
          </div>
        ) : letters.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">아직 올라온 기도편지가 없습니다.</p>
        ) : (
          <ul className="mt-4 divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
            {letters.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
                <span className="shrink-0 text-sm font-semibold text-brand-700">{formatDate(kstIso(l.letter_date))}</span>
                <span className="min-w-0 flex-1 truncate text-gray-900">{l.title || "기도편지"}</span>
                <span className="flex shrink-0 gap-2">
                  {l.files.map((f, i) =>
                    l.urls[i] ? (
                      <a
                        key={f.path}
                        href={l.urls[i]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-brand-200 px-3 py-1 text-sm font-semibold text-brand-700 hover:bg-brand-50"
                      >
                        {l.files.length > 1 ? `${i + 1}쪽 ` : ""}
                        {f.type === "application/pdf" ? "편지 열기 (PDF)" : "편지 보기"}
                      </a>
                    ) : null,
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
