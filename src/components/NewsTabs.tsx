import Link from "next/link";
import NewBadge from "@/components/NewBadge";

const TABS = [
  ["notice", "공지사항", "/news?tab=notice"],
  ["bulletin", "주보", "/news?tab=bulletin"],
  ["prayers", "중보기도제목", "/news/prayers"],
  ["album", "그레이스 사진첩", "/news?tab=album"],
] as const;

export type NewsTab = (typeof TABS)[number][0];

/** 교회 소식 탭 (목록 · 주보 보기 화면 공용) */
export default function NewsTabs({ active }: { active: NewsTab }) {
  return (
    <div className="flex overflow-x-auto shadow-[inset_0_-1px_0_var(--color-gray-200)] [scrollbar-width:none] sm:gap-2 [&::-webkit-scrollbar]:hidden">
      {TABS.map(([v, label, href]) => (
        <Link
          key={v}
          href={href}
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-semibold sm:px-4 sm:text-base ${active === v ? "border-brand-600 text-brand-700" : "border-transparent text-gray-500 hover:text-gray-800"}`}
        >
          {label}
          <NewBadge kind={v} />
        </Link>
      ))}
    </div>
  );
}
