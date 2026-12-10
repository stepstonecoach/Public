import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { graceS, graceSupport } from "@/data/graceS";

export const metadata: Metadata = { title: "GRACE + S" };

/** GRACE MINISTRY + S (문구는 data/graceS.ts) */
export default function GraceSPage() {
  const s = graceSupport;
  return (
    <>
      <PageHeader title="GRACE MINISTRY + S" description="하나님을 높이고 세상을 살리는 교회" />
      <Container className="mt-8 max-w-4xl sm:mt-12">
        <ul className="space-y-2.5">
          {graceS.map((g, i) => (
            <li
              key={g.letter}
              className={`grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 rounded-2xl px-5 py-4 sm:grid-cols-[13rem_1fr_auto] sm:px-7 ${
                i === 0 ? "bg-brand-800 text-white" : "border border-gray-200 bg-white"
              }`}
            >
              <p className="row-span-2 text-xl font-bold sm:row-span-1 sm:text-2xl">
                {g.letter} <span className="font-normal opacity-60">—</span> {g.word}
              </p>
              <p className={`sm:text-lg ${i === 0 ? "text-white" : "text-gray-700"}`}>{g.meaning}</p>
              <p className={`text-sm font-semibold sm:text-right sm:text-lg ${i === 0 ? "text-accent-300" : "text-brand-700"}`}>→ {g.ministry}</p>
            </li>
          ))}
          <li className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 rounded-2xl bg-gray-900 px-5 py-4 text-white sm:grid-cols-[13rem_1fr_auto] sm:px-7">
            <p className="row-span-2 text-xl font-bold text-accent-300 sm:row-span-1 sm:text-2xl">
              + {s.letter} <span className="font-normal opacity-60">—</span> {s.word}
            </p>
            <p className="sm:text-lg">{s.meaning}</p>
            <p className="text-sm text-gray-300 sm:text-right sm:text-base">→ {s.ministry}</p>
          </li>
        </ul>
      </Container>
    </>
  );
}
