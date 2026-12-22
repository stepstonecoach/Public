import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { missionIntro, missionaries } from "@/data/missions";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "협력선교사" };
export const dynamic = "force-dynamic";

/** 협력선교사 — 소개(누구나, data/missions.ts). 가정 사진은 승인 성도만(비공개 저장소 mission-photos, missions.photo_path) */
export default async function MissionsPage() {
  const { supabase, profile } = await getSession();
  const photos = new Map<string, string>(); // code → 서명 주소
  const intros = new Map<string, string>(); // code → 승인 성도용 소개 글 (missions.intro)
  if (profile?.status === "approved") {
    const { data } = await supabase.from("missions").select("code, photo_path, intro");
    const all = (data ?? []) as { code: string | null; photo_path: string | null; intro: string | null }[];
    for (const r of all) if (r.code && r.intro?.trim()) intros.set(r.code, r.intro.trim());
    const rows = all.filter((r): r is { code: string | null; photo_path: string; intro: string | null } => !!r.photo_path);
    if (rows.length) {
      const { data: urls } = await supabase.storage.from("mission-photos").createSignedUrls(rows.map((r) => r.photo_path), 3600);
      rows.forEach((r, i) => {
        const u = urls?.[i]?.signedUrl;
        if (r.code && u) photos.set(r.code, u);
      });
    }
  }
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
              <li key={m.region} className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white">
                {photos.get(m.code) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photos.get(m.code)} alt={`${m.names} 선교사 가정`} className="aspect-square w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col px-5 py-5">
                <p className="font-bold text-brand-900">
                  {m.region}
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-gray-800">{m.names}</span>
                </p>
                <div className="mt-2 space-y-2 text-sm leading-6 text-gray-600">
                  {(intros.get(m.code) ?? m.text).split(/\n\s*\n/).map((para, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {para}
                    </p>
                  ))}
                </div>
                <Link
                  href={`/news/missions/${m.code}`}
                  className="mt-auto self-end pt-4 text-sm font-semibold text-brand-700 hover:underline"
                >
                  기도편지 보러가기 →
                </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>

      </Container>
    </>
  );
}
