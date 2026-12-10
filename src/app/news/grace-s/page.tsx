import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { graceS } from "@/data/graceS";

export const metadata: Metadata = { title: "GRACE + S" };

/** GRACE + S — 그레이스교회가 함께 세워 가는 여섯 가지 (2026.12.6 주일설교 참고) */
export default function GraceSPage() {
  return (
    <>
      <PageHeader title="GRACE + S" description="그레이스교회가 함께 세워 가는 여섯 가지 사역입니다." />
      <Container className="mt-8 max-w-4xl">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {graceS.map((g) => (
            <li key={g.letter} className="flex gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-5">
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl font-extrabold ${
                  g.letter === "S" ? "bg-accent-500 text-brand-900" : "bg-brand-600 text-white"
                }`}
              >
                {g.letter}
              </span>
              <div>
                <h2 className="text-lg font-bold text-gray-900">{g.title}</h2>
                <p className="mt-1 text-sm leading-6 text-gray-600">{g.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
