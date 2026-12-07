import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { church } from "@/data/church";

export const metadata: Metadata = { title: "교회소개" };

export default function AboutPage() {
  const { intro } = church;
  return (
    <>
      <PageHeader title="교회소개" description={`${church.fullName} · ${church.description}`} />
      <Container className="mt-12 grid gap-12 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="text-2xl font-bold text-gray-900">{intro.headline}</h2>
          <div className="mt-4 space-y-4 leading-relaxed text-gray-700">
            {intro.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>

          <h2 className="mt-12 text-2xl font-bold text-gray-900">비전</h2>
          <ol className="mt-4 space-y-3">
            {intro.vision.map((v, i) => (
              <li key={v} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                  {i + 1}
                </span>
                <span className="pt-0.5 text-gray-700">{v}</span>
              </li>
            ))}
          </ol>
        </section>

        <aside className="rounded-2xl bg-brand-50 p-6">
          <p className="text-sm font-medium text-accent-700">{intro.pastor.title}</p>
          <p className="mt-1 text-xl font-bold text-brand-900">{intro.pastor.name}</p>
          <p className="mt-4 whitespace-pre-line leading-relaxed text-gray-700">{intro.pastor.message}</p>
        </aside>
      </Container>
    </>
  );
}
