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
  { href: "/admin/news", label: "소식" },
  { href: "/admin/guide", label: "가이드 비밀번호" },
  { href: "/admin/cells", label: "소속기관 관리" },
  { href: "/admin/missions", label: "협력선교지" },
  { href: "/admin/readings", label: "본문·해설 관리" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="pb-10">
      <div className="border-b border-gray-200 bg-gray-50">
        <Container className="flex items-center gap-1 overflow-x-auto py-2">
          <span className="mr-3 shrink-0 text-sm font-bold text-gray-900">관리자</span>
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="shrink-0 rounded-md px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-white hover:text-brand-700"
            >
              {t.label}
            </Link>
          ))}
        </Container>
      </div>
      {children}
    </div>
  );
}
