import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "관리자" };
export const dynamic = "force-dynamic";

const tabs = [
  { href: "/admin/members", label: "성도 관리" },
  { href: "/admin/cell-reports", label: "셀보고서" },
  { href: "/admin/calendar", label: "그레이스 달력" },
  { href: "/admin/videos", label: "설교 영상" },
  { href: "/admin/nextgen", label: "다음세대와 함께" },
  { href: "/admin/news", label: "교회 소식" },
  { href: "/admin/cells", label: "소속기관 관리" },
  { href: "/admin/missions", label: "선교기도제목" },
  { href: "/admin/readings", label: "본문·해설 관리" },
  { href: "/admin/talents", label: "달란트 현황" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="pb-10">
      <div className="border-b border-gray-200 bg-gray-50">
        {/* 좁은 화면: 두 줄(5개 + 5개)로 모두 보이게, 넓은 화면: 한 줄 */}
        <Container className="py-1.5 lg:flex lg:items-center lg:gap-1 lg:py-2">
          <span className="mr-3 hidden shrink-0 text-sm font-bold text-gray-900 lg:inline">관리자</span>
          {[tabs.slice(0, 5), tabs.slice(5)].map((row, i) => (
            <div key={i} className="grid grid-flow-col auto-cols-fr gap-0.5 lg:flex lg:gap-1">
              {row.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className="whitespace-nowrap rounded-md px-1 py-1.5 text-center text-xs font-medium text-gray-600 hover:bg-white hover:text-brand-700 sm:text-sm lg:px-3"
                >
                  {t.label}
                </Link>
              ))}
            </div>
          ))}
        </Container>
      </div>
      {children}
    </div>
  );
}
