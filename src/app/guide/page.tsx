import type { Metadata } from "next";
import type { ReactNode } from "react";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import WorshipTable from "@/components/WorshipTable";
import { onlineEtiquette, worshipEtiquette, worshipIntro } from "@/data/guide";

export const metadata: Metadata = { title: "예배 안내" };

/** 예배 안내 (메인 메뉴 '예배 안내' — 예전 '그레이스 가이드'. 시설 안내는 2026-12 삭제) */
export default function GuidePage() {
  return (
    <>
      <PageHeader title="예배 안내" description="그레이스교회 예배 시간과 예배 에티켓" />
      <Container className="mt-6 max-w-5xl space-y-9 sm:mt-10 sm:space-y-12">
        <Section id="worship" title={["그레이스교회", "예배 안내"]}>
          <div className="space-y-1 leading-7 text-gray-700">
            {worshipIntro.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        </Section>
        <div className="-mt-5">
          <WorshipTable />
        </div>

        <div className="grid gap-7 lg:ml-[16rem] lg:grid-cols-2">
          <Rules title="예배 에티켓" items={worshipEtiquette.map((text) => ({ text }))} />
          <Rules title="온라인 예배 에티켓" items={onlineEtiquette.map((text) => ({ text }))} />
        </div>
      </Container>
    </>
  );
}

function Section({ id, title, children }: { id?: string; title: [string, string]; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-3 lg:grid-cols-[16rem_1fr] lg:gap-10">
      <h2 className="border-l-[5px] border-brand-700 pl-3 text-xl font-bold leading-snug text-gray-900 sm:text-3xl">
        {title[0]}
        <br />
        {title[1]}
      </h2>
      <div className="lg:pt-1">{children}</div>
    </section>
  );
}

function Rules({ title, items }: { title: string; items: { text: string; sub?: string }[] }) {
  return (
    <div>
      <h3 className="mb-2 text-base font-bold text-gray-900 sm:text-lg">{title}</h3>
      <ol className="space-y-1 text-[15px] text-gray-700">
        {items.map((it, i) => (
          <li key={i} className="flex gap-1.5 leading-6">
            <span className="w-5 shrink-0 font-semibold text-brand-700">{i + 1}.</span>
            <span>
              {it.text}
              {it.sub && <span className="block text-sm text-gray-500">({it.sub})</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
