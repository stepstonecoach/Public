import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "협력선교사" };
export const dynamic = "force-dynamic";

type Mission = { id: string; name: string; prayer: string };

/** 협력선교사 — 선교지와 기도제목 (DB 정책상 승인 성도만 조회) */
export default async function MissionsPage() {
  const { supabase, user, profile } = await getSession();
  const approved = profile?.status === "approved";
  const { data } = approved ? await supabase.from("missions").select("id, name, prayer").order("name") : { data: null };
  const missions = (data ?? []) as Mission[];

  return (
    <>
      <PageHeader title="협력선교사" description="그레이스교회가 함께 기도하며 동역하는 선교지입니다." />
      <Container className="mt-8 max-w-3xl">
        {!approved ? (
          <div className="rounded-2xl bg-gray-50 px-5 py-8 text-center text-gray-600">
            <p>선교지의 기도제목은 승인된 성도만 볼 수 있습니다.</p>
            {!user && (
              <Link href="/login?next=/news/missions" className="mt-4 inline-block rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700">
                로그인
              </Link>
            )}
          </div>
        ) : missions.length === 0 ? (
          <p className="rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">등록된 선교지가 아직 없습니다.</p>
        ) : (
          <ul className="space-y-4">
            {missions.map((m) => (
              <li key={m.id} className="rounded-2xl border border-gray-200 px-5 py-4">
                <h2 className="font-bold text-brand-900">{m.name}</h2>
                {m.prayer.trim() ? (
                  <p className="mt-2 whitespace-pre-line leading-7 text-gray-700">{m.prayer}</p>
                ) : (
                  <p className="mt-2 text-sm text-gray-400">기도제목이 아직 등록되지 않았습니다.</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
