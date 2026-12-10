import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { focusLabel, graceS, graceSupport } from "@/data/graceS";

export const metadata: Metadata = { title: "GRACE + S" };

/** GRACE MINISTRY + S (문구는 data/graceS.ts) */
export default function GraceSPage() {
  const s = graceSupport;
  return (
    <>
      <PageHeader compact title="GRACE MINISTRY + S" description="하나님을 높이고 세상을 살리는 교회" />
      <Container className="mt-5 max-w-4xl sm:mt-8">
        <ul className="space-y-2">
          {graceS.map((g) => (
            <li
              key={g.letter}
              className={`grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 rounded-2xl px-5 py-3 sm:grid-cols-[13rem_1fr_auto] sm:px-7 ${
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
            </li>
          ))}
          <li className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 rounded-2xl border border-gray-200 bg-white px-5 py-3 sm:grid-cols-[13rem_1fr_auto] sm:px-7">
            <p className="row-span-2 text-xl font-bold text-accent-700 sm:row-span-1 sm:text-2xl">
              + {s.letter} <span className="font-normal opacity-60">—</span> {s.word}
            </p>
            <p className="text-gray-700 sm:text-lg">{s.meaning}</p>
            <p className="text-right text-sm font-semibold text-brand-700 sm:text-lg">→ {s.ministry}</p>
          </li>
        </ul>
      </Container>
    </>
  );
}
