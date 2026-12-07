import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { formatDate } from "@/lib/format";
import { getNotice } from "@/lib/news";

export const dynamic = "force-dynamic";

export default async function NoticePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = await getNotice(id);
  if (!n) notFound();
  return (
    <Container className="mt-8 max-w-3xl">
      <Link href="/news?tab=notice" className="text-sm text-gray-500 hover:text-brand-700">
        ← 공지사항
      </Link>
      <article className="mt-4">
        <h1 className="text-2xl font-bold text-gray-900">{n.title}</h1>
        <p className="mt-2 text-sm text-gray-500">{formatDate(n.created_at)}</p>
        <div className="mt-6 whitespace-pre-line border-t border-gray-100 pt-6 leading-8 text-gray-800">{n.body}</div>
      </article>
    </Container>
  );
}
