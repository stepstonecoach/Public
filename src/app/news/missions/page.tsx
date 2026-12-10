import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { getSession } from "@/lib/auth";
import { localMinistry, missionIntro, missionaries } from "@/data/missions";

export const metadata: Metadata = { title: "협력선교사" };
export const dynamic = "force-dynamic";

type Mission = { id: string; name: string; prayer: string };

/**
 * 협력선교사 — 소개(누구나, data/missions.ts) + 기도제목(missions 테이블, 승인 성도만)
 */
export default async function MissionsPage() {
  const { supabase, user, profile } = await getSession();
  const approved = profile?.status === "approved";
  const { data } = approved ? await supabase.from("missions").select("id, name, prayer").order("name") : { data: null };
  const prayers = ((data ?? []) as Mission[]).filter((m) => m.prayer.trim());

  return (
    <>
      <PageHeader title="협력선교사" description="그레이스교회가 함께 기도하며 동역하는 선교와 사역입니다." />
      <Container className="mt-8 max-w-4xl space-y-12 sm:mt-12">
        {/* 그레이스 선교 사역 */}
        <section className="rounded-2xl bg-brand-50/60 px-5 py-6 sm:px-8">
          <h2 className="text-xl font-bold text-gray-900">{missionIntro.title}</h2>
          <p className="mt-1 font-semibold text-accent-700">{missionIntro.subtitle}</p>
          <div className="mt-3 space-y-2 leading-7 text-gray-700">
            {missionIntro.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>

        {/* 협력선교사 */}
        <section>
          <h2 className="text-xl font-bold text-gray-900">협력선교사</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {missionaries.map((m) => (
              <li key={m.region} className="rounded-2xl border border-gray-200 bg-white px-5 py-5">
                <p className="font-bold text-brand-900">
                  {m.region}
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-gray-800">{m.names}</span>
                </p>
                <p className="mt-2 text-sm leading-6 text-gray-600">{m.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 국내 전도 및 구제 */}
        <section>
          <h2 className="text-xl font-bold text-gray-900">{localMinistry.title}</h2>
          <div className="mt-3 space-y-2 leading-7 text-gray-700">
            {localMinistry.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {localMinistry.items.map((it) => (
              <li key={it.title} className="rounded-2xl border border-gray-200 bg-white px-5 py-5">
                <h3 className="font-bold text-brand-900">{it.title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">{it.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 선교 기도제목 — 승인 성도만 */}
        <section>
          <h2 className="text-xl font-bold text-gray-900">선교 기도제목</h2>
          {!approved ? (
            <div className="mt-4 rounded-2xl bg-gray-50 px-5 py-6 text-center text-gray-600">
              <p>선교지의 기도제목은 승인된 성도만 볼 수 있습니다.</p>
              {!user && (
                <Link href="/login?next=/news/missions" className="mt-4 inline-block rounded-xl bg-brand-600 px-5 py-2.5 font-bold text-white hover:bg-brand-700">
                  로그인
                </Link>
              )}
            </div>
          ) : prayers.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-gray-50 px-5 py-6 text-center text-gray-500">등록된 기도제목이 아직 없습니다.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {prayers.map((m) => (
                <li key={m.id} className="rounded-2xl border border-gray-200 px-5 py-4">
                  <h3 className="font-bold text-brand-900">{m.name}</h3>
                  <p className="mt-2 whitespace-pre-line leading-7 text-gray-700">{m.prayer}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Container>
    </>
  );
}
