import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import WorshipTable from "@/components/WorshipTable";
import { church } from "@/data/church";

export const metadata: Metadata = { title: "예배안내" };
export const revalidate = 3600; // 새로 시작하는 예배의 '○월부터' 표시가 날짜 따라 사라지도록

export default function WorshipPage() {
  return (
    <>
      <PageHeader title="예배안내" description="함께 예배하는 자리에 여러분을 초대합니다." />
      <Container className="mt-12">
        <WorshipTable />

        {/* 온라인 헌금 */}
        <section className="mt-12 rounded-2xl border border-accent-300 bg-accent-100/40 p-6">
          <h2 className="text-lg font-bold text-gray-900">온라인 헌금 안내</h2>
          <p className="mt-2 text-sm text-gray-600">
            교회에 직접 출석하시기 어렵거나 타지에 계신 성도님들은 아래 계좌로 헌금하실 수 있습니다.
          </p>
          <p className="mt-4 text-lg font-semibold text-brand-900">
            {church.offering.bank} {church.offering.account}
            <span className="ml-2 text-sm font-normal text-gray-600">(예금주: {church.offering.holder})</span>
          </p>
          <p className="mt-2 text-sm text-gray-600">{church.offering.note}</p>
        </section>
      </Container>
    </>
  );
}
