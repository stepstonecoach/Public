import type { Metadata } from "next";
import Container from "@/components/Container";
import CopyButton from "@/components/CopyButton";
import PageHeader from "@/components/PageHeader";
import { church } from "@/data/church";

export const metadata: Metadata = { title: "온라인 헌금 안내" };

/** 교회 소식 > 온라인 헌금 (문구·계좌는 church.ts offering) */
export default function OfferingPage() {
  const o = church.offering;
  return (
    <>
      <PageHeader title="온라인 헌금 안내" />
      <Container className="mt-8 max-w-3xl sm:mt-12">
        <section className="rounded-2xl border border-accent-300 bg-accent-100/40 p-5 sm:p-8">
          <p className="leading-7 text-gray-800">{o.intro}</p>
          <p className="mt-4 leading-7 text-gray-800">
            · {o.note}
            <br />
            <span className="text-gray-500">{o.example}</span>
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2 rounded-xl bg-white px-4 py-3 text-brand-900">
            <span className="font-bold">온라인 헌금 계좌 :</span>
            <span className="text-lg font-semibold">
              {o.bank} {o.account}
            </span>
            <span className="text-sm text-gray-600">(예금주: {o.holder})</span>
            <CopyButton text={`${o.bank} ${o.account}`} label="계좌복사" />
          </div>
        </section>
      </Container>
    </>
  );
}
