import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { depts, nextGenIntro } from "@/data/nextGenDepts";

export const metadata: Metadata = { title: "다음세대" };

const photoUrl = (path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://bkflevfcyghazdqjivbp.supabase.co"}/storage/v1/object/public/albums/${path}`;

/** 다음세대 — 주일학교 · 학생부 소개 (문구·사진: data/nextGenDepts.ts) */
export default function NextGenPage() {
  return (
    <>
      <PageHeader title="다음세대" description={nextGenIntro} />
      <Container className="mt-6 max-w-5xl sm:mt-10">
        <nav className="flex gap-2 text-sm" aria-label="부서 바로가기">
          {depts.map((d) => (
            <a key={d.id} href={`#${d.id}`} className="rounded-full bg-brand-50 px-3.5 py-1.5 font-semibold text-brand-700 hover:bg-brand-100">
              {d.name}
            </a>
          ))}
          <Link href="/sermons#nextgen" className="rounded-full bg-accent-100 px-3.5 py-1.5 font-semibold text-accent-700 hover:opacity-90">
            다음세대와 함께 (가정 카드)
          </Link>
        </nav>

        <div className="mt-8 space-y-16 sm:mt-10">
          {depts.map((d) => (
            <section key={d.id} id={d.id} className="scroll-mt-20" aria-labelledby={`${d.id}-title`}>
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-gray-200 pb-3">
                <div>
                  <p className="text-sm font-semibold text-accent-700">{d.target}</p>
                  <h2 id={`${d.id}-title`} className="text-2xl font-extrabold text-brand-900 sm:text-3xl">
                    {d.name}
                  </h2>
                </div>
                <p className="text-sm font-semibold text-brand-700 sm:text-base">{d.lead}</p>
              </div>

              <div className={`mt-5 grid gap-6 ${d.info.length || d.highlights.length ? "md:grid-cols-[1fr_16rem]" : ""}`}>
                <div className="space-y-3 leading-8 text-gray-800">
                  {d.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
                {(d.info.length > 0 || d.highlights.length > 0) && (
                <div className="space-y-3 rounded-2xl bg-brand-50/70 p-4 text-sm">
                  {d.info.length > 0 && (
                    <dl className="space-y-1.5">
                      {d.info.map((x) => (
                        <div key={x.label} className="flex gap-3">
                          <dt className="w-10 shrink-0 font-semibold text-brand-700">{x.label}</dt>
                          <dd className="text-gray-800">{x.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {d.highlights.length > 0 && (
                  <div>
                    <p className="font-semibold text-brand-700">함께하는 일</p>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {d.highlights.map((h) => (
                        <li key={h} className="rounded-full bg-white px-2.5 py-1 text-gray-700">
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                  )}
                </div>
                )}
              </div>

              <ul className="mt-6 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                {d.photos.map((ph) => (
                  <li key={ph.path}>
                    <figure className="overflow-hidden rounded-xl bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photoUrl(ph.path)} alt={ph.caption} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                      <figcaption className="bg-white px-2 py-1.5 text-xs text-gray-600">{ph.caption}</figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-12 text-center text-sm text-gray-500">
          더 많은 사진은{" "}
          <Link href="/news?tab=album" className="text-brand-700 hover:underline">
            그레이스 사진첩
          </Link>
          에서 보실 수 있습니다.
        </p>
      </Container>
    </>
  );
}
