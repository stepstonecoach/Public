import Link from "next/link";

const TABS = [
  ["notice", "공지사항", "/news?tab=notice"],
  ["bulletin", "주보", "/news?tab=bulletin"],
  ["album", "그레이스 사진첩", "/news?tab=album"],
  ["missions", "협력선교사", "/news/missions"],
] as const;

export type NewsTab = (typeof TABS)[number][0];

/** 교회 소식 탭 (목록 · 주보 보기 · 협력선교사 화면 공용) */
export default function NewsTabs({ active }: { active: NewsTab }) {
  return (
    <div className="flex overflow-x-auto border-b border-gray-200 sm:gap-2">
      {TABS.map(([v, label, href]) => (
        <Link
          key={v}
          href={href}
          className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-semibold sm:px-4 sm:text-base ${active === v ? "border-brand-600 text-brand-700" : "border-transparent text-gray-500 hover:text-gray-800"}`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}
