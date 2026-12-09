import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { church, currentMotto, mottoImages } from "@/data/church";

export const metadata: Metadata = { title: "교회소개" };
export const revalidate = 3600; // 연도별 표어 자동 전환

export default function AboutPage() {
  const { intro } = church;
  const motto = currentMotto();

  return (
    <>
      <PageHeader title="교회소개" description={`${church.fullName} · ${church.description}`} />
      <Container className="mt-12 grid gap-12 lg:grid-cols-3">
        <div className="space-y-14 lg:col-span-2">
          {/* 말씀 */}
          <section>
            <p className="text-sm font-semibold text-accent-700">{intro.verse.reference}</p>
            <h2 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">{intro.verse.title}</h2>
            <div className="mt-5 space-y-3 border-l-4 border-brand-400 pl-5 leading-8 text-gray-700">
              {intro.verse.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
          </section>

          {/* 소개 + 3대 이념 */}
          <section>
            <h2 className="text-2xl font-bold text-gray-900">그레이스교회는</h2>
            <div className="mt-4 space-y-4 leading-8 text-gray-700">
              {intro.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <ul className="mt-6 grid grid-cols-3 gap-3">
              {intro.vision.map((v) => (
                <li key={v} className="rounded-xl bg-brand-50 px-3 py-4 text-center font-bold text-brand-800">
                  {v}
                </li>
              ))}
            </ul>
            {motto &&
              (mottoImages[motto.year] ? (
                <figure className="mt-6 flex items-end gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mottoImages[motto.year].dark}
                    width={mottoImages[motto.year].width}
                    height={mottoImages[motto.year].height}
                    alt={`${motto.year} 표어 ${motto.text}`}
                    className="h-auto w-56 sm:w-72"
                  />
                  <figcaption className="mb-1 text-sm font-semibold text-accent-700">{motto.year} 표어</figcaption>
                </figure>
              ) : (
                <p className="mt-6 text-gray-700">
                  <span className="mr-2 text-sm font-semibold text-accent-700">{motto.year} 표어</span>
                  “{motto.text}”
                </p>
              ))}
          </section>

          {/* 연혁 */}
          <section>
            <h2 className="text-2xl font-bold text-gray-900">걸어온 길</h2>
            <ol className="mt-5 space-y-4 border-l-2 border-brand-100 pl-6">
              {intro.history.map((h) => (
                <li key={h.date} className="relative">
                  <span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full bg-brand-500 ring-4 ring-white" />
                  <p className="text-sm font-semibold text-brand-700">{h.date}</p>
                  <p className="text-gray-700">{h.text}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* 섬기는 사람들 */}
        <aside className="h-fit space-y-6 rounded-2xl bg-brand-50 p-6">
          <div>
            <p className="text-sm font-medium text-accent-700">{intro.pastor.title}</p>
            <p className="mt-1 text-xl font-bold text-brand-900">{intro.pastor.name}</p>
            {intro.pastor.message && (
              <p className="mt-4 whitespace-pre-line leading-relaxed text-gray-700">{intro.pastor.message}</p>
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-900">섬기는 사람들</h2>
            <ul className="mt-3 divide-y divide-brand-100">
              {intro.staff.map((s) => (
                <li key={s.name} className="flex items-center justify-between py-2 text-sm">
                  <span className="font-medium text-gray-900">{s.name}</span>
                  <span className="text-gray-500">{s.title}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </Container>
    </>
  );
}
