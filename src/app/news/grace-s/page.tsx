import type { Metadata } from "next";
import Image from "next/image";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { focusLabel, graceS, graceSections, graceSupport } from "@/data/graceS";

export const metadata: Metadata = { title: "GRACE + S" };

const ids: Record<string, string> = { G: "glorify", R: "relate", A: "act", C: "connect", E: "equip", S: "support" };

/** GRACE MINISTRY + S (문구는 data/graceS.ts, 메뉴 하위 6개는 아래 사역 소개 #id 로 이동) */
export default function GraceSPage() {
  const s = graceSupport;
  return (
    <>
      <PageHeader compact title="GRACE MINISTRY + S" description="하나님을 높이고 세상을 살리는 교회" />
      <Container className="mt-5 max-w-4xl sm:mt-8">
        <ul className="space-y-2">
          {graceS.map((g) => (
            <li key={g.letter}>
              <a
                href={`#${ids[g.letter]}`}
                className={`grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 rounded-2xl px-5 py-3 transition hover:shadow-md sm:grid-cols-[13rem_1fr_auto] sm:px-7 ${
                  g.focus ? "bg-brand-800 text-white" : "border border-gray-200 bg-white"
                }`}
              >
                <p className="row-span-2 text-xl font-bold sm:row-span-1 sm:text-2xl">
                  {g.letter} <span className="font-normal opacity-60">—</span> {g.word}
                </p>
                <p className={`sm:text-lg ${g.focus ? "text-white" : "text-gray-700"}`}>
                  {g.meaning}
                  {g.focus && <span className="ml-1.5 text-sm font-semibold text-accent-300">{focusLabel}</span>}
                </p>
                <p className={`text-right text-sm font-semibold sm:text-lg ${g.focus ? "text-accent-300" : "text-brand-700"}`}>→ {g.ministry}</p>
              </a>
            </li>
          ))}
          <li>
            <a
              href="#support"
              className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 rounded-2xl border border-gray-200 bg-white px-5 py-3 transition hover:shadow-md sm:grid-cols-[13rem_1fr_auto] sm:px-7"
            >
              <p className="row-span-2 text-xl font-bold text-accent-700 sm:row-span-1 sm:text-2xl">
                + {s.letter} <span className="font-normal opacity-60">—</span> {s.word}
              </p>
              <p className="text-gray-700 sm:text-lg">{s.meaning}</p>
              <p className="text-right text-sm font-semibold text-brand-700 sm:text-lg">→ {s.ministry}</p>
            </a>
          </li>
        </ul>
      </Container>

      {/* 사역 소개 (01 예배와 교제, 그리고 섬김 / 02 복음을 전하고 제자를 세우는 일) */}
      <Container className="mt-16 max-w-6xl space-y-20 sm:mt-24">
        {graceSections.map((sec) => (
          <section key={sec.no} id={`grace-${sec.no}`} className="scroll-mt-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-2xl font-extrabold tracking-tight text-brand-900 sm:text-4xl">{sec.title}</h2>
              <p className="flex items-center gap-3 text-sm font-bold tracking-[0.2em] text-brand-700">
                <span className="h-0.5 w-8 bg-accent-500" />
                GRACE + S <span className="text-gray-400">/</span> {sec.no}
              </p>
            </div>
            <ul className="mt-8 grid gap-12 md:grid-cols-3 md:gap-8">
              {sec.items.map((m, i) => (
                // 메뉴에서 들어오면 단락 제목까지 보이도록 여백(scroll-mt)
                <li key={m.id} id={m.id} className={`group md:scroll-mt-44 ${i === 0 ? "scroll-mt-44" : "scroll-mt-20"}`}>
                  <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-gray-100 ring-brand-500 ring-offset-4 group-target:ring-2">
                    <Image src={m.photo} alt={`${m.word} ${m.area} 사역`} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                  </div>
                  <div className="mt-5 flex items-center gap-4 border-b border-gray-200 pb-5">
                    <span className="font-serif text-6xl leading-none text-brand-700">
                      {m.letter.startsWith("+") ? (
                        <>
                          <span className="align-middle text-3xl">+</span>
                          {m.letter.slice(1)}
                        </>
                      ) : (
                        m.letter
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold tracking-wide text-brand-700">{m.word}</p>
                      <p className="text-sm text-gray-600">{m.area}</p>
                    </div>
                    {m.focus && <span className="shrink-0 rounded-md bg-accent-100 px-2.5 py-1 text-sm font-bold text-accent-700">2027 중점</span>}
                  </div>
                  <h3 className="mt-5 text-xl font-extrabold text-gray-900 sm:text-2xl">{m.title}</h3>
                  <p className="mt-3 leading-8 text-gray-700">{m.text}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Container>
    </>
  );
}
