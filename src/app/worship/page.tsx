import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { church } from "@/data/church";

export const metadata: Metadata = { title: "예배안내" };

export default function WorshipPage() {
  return (
    <>
      <PageHeader title="예배안내" description="함께 예배하는 자리에 여러분을 초대합니다." />
      <Container className="mt-12">
        {/* 모바일: 카드 / 데스크톱: 표 */}
        <ul className="space-y-3 md:hidden">
          {church.worship.map((w) => (
            <li key={w.name} className="rounded-xl border border-gray-100 p-4 shadow-sm">
              <p className="font-semibold text-brand-800">{w.name}</p>
              <p className="mt-1 text-sm text-gray-600">
                {w.day} · {w.time} · {w.place}
              </p>
              {w.note && <p className="mt-1 text-xs text-gray-500">{w.note}</p>}
            </li>
          ))}
        </ul>

        <table className="hidden w-full overflow-hidden rounded-xl text-left md:table">
          <thead className="bg-brand-700 text-white">
            <tr>
              <th className="px-5 py-3 font-semibold">예배</th>
              <th className="px-5 py-3 font-semibold">요일</th>
              <th className="px-5 py-3 font-semibold">시간</th>
              <th className="px-5 py-3 font-semibold">장소</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {church.worship.map((w) => (
              <tr key={w.name} className="hover:bg-brand-50">
                <td className="px-5 py-4 font-medium text-gray-900">
                  {w.name}
                  {w.note && <span className="ml-2 text-xs text-gray-500">{w.note}</span>}
                </td>
                <td className="px-5 py-4 text-gray-700">{w.day}</td>
                <td className="px-5 py-4 text-gray-700">{w.time}</td>
                <td className="px-5 py-4 text-gray-700">{w.place}</td>
              </tr>
            ))}
          </tbody>
        </table>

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
