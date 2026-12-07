import Link from "next/link";

/** 숫자 탭 (10개씩 묶음) */
export default function NewsPager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  const start = Math.floor((page - 1) / 10) * 10 + 1;
  const numbers = Array.from({ length: Math.min(10, pages - start + 1) }, (_, i) => start + i);
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-1 text-sm" aria-label="페이지">
      {start > 1 && (
        <Link href={href(start - 1)} className="rounded-md px-2.5 py-1.5 text-gray-600 hover:bg-gray-100">
          ‹
        </Link>
      )}
      {numbers.map((n) => (
        <Link
          key={n}
          href={href(n)}
          aria-current={n === page ? "page" : undefined}
          className={`min-w-8 rounded-md px-2.5 py-1.5 text-center font-medium ${n === page ? "bg-brand-600 text-white" : "text-gray-700 hover:bg-gray-100"}`}
        >
          {n}
        </Link>
      ))}
      {start + 10 <= pages && (
        <Link href={href(start + 10)} className="rounded-md px-2.5 py-1.5 text-gray-600 hover:bg-gray-100">
          ›
        </Link>
      )}
    </nav>
  );
}
