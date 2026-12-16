import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import VisitActions from "@/components/VisitActions";
import { church } from "@/data/church";

export const metadata: Metadata = { title: "처음 오시는 분" };

export default function WelcomePage() {
  return (
    <>
      <PageHeader title="처음 오시는 분" description="그레이스교회에 오신 것을 환영합니다." />
      <Container className="mt-8 max-w-3xl space-y-6 sm:mt-12">
        <section className="rounded-2xl bg-brand-50/60 px-5 py-6 sm:px-8">
          <h2 className="text-lg font-bold text-brand-900">처음 오시는 분</h2>
          <p className="mt-2 leading-7 text-gray-800">{church.welcome}</p>
        </section>

        <section className="rounded-2xl border border-gray-200 px-5 py-6 sm:px-8">
          <h2 className="text-lg font-bold text-brand-900">오시는 길</h2>
          <dl className="mt-3 space-y-2 text-gray-800">
            <div className="flex gap-3">
              <dt className="w-16 shrink-0 font-semibold text-brand-700">주소</dt>
              <dd>{church.addressFull}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-16 shrink-0 font-semibold text-brand-700">방문 문의</dt>
              <dd>
                <a href={`tel:${church.visitPhone.replace(/-/g, "")}`} className="hover:underline">
                  {church.visitPhone}
                </a>
              </dd>
            </div>
            {church.directions.parking && (
              <div className="flex gap-3">
                <dt className="w-16 shrink-0 font-semibold text-brand-700">주차</dt>
                <dd>{church.directions.parking}</dd>
              </div>
            )}
          </dl>
          <div className="mt-4">
            <VisitActions />
          </div>
          <Link href="/location" className="mt-4 inline-block text-sm font-medium text-brand-700 hover:underline">
            지도와 대중교통 안내 보기 →
          </Link>
        </section>
      </Container>
    </>
  );
}
