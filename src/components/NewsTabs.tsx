import Link from "next/link";

const TABS = [
  ["notice", "공지사항"],
  ["bulletin", "주보"],
  ["album", "그레이스 사진첩"],
] as const;

/** 교회 소식 탭 (목록 · 주보 보기 화면 공용) */
export default function NewsTabs({ active }: { active: "notice" | "bulletin" | "album" }) {
  return (
    <div className="flex gap-2 border-b border-gray-200">
      {TABS.map(([v, label]) => (
        <Link
          key={v}
          href={`/news?tab=${v}`}
          className={`-mb-px border-b-2 px-4 py-2.5 font-semibold ${active === v ? "border-brand-600 text-brand-700" : "border-transparent text-gray-500 hover:text-gray-800"}`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}
