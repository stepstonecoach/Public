import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import NewsTabs from "@/components/NewsTabs";
import { formatDate } from "@/lib/format";
import { kstIso } from "@/lib/meditations";
import { bulletinFileUrl, getBulletin } from "@/lib/news";

export const dynamic = "force-dynamic";

export default async function BulletinPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await getBulletin(id);
  if (!b) notFound();
  const images = b.files.filter((f) => f.type.startsWith("image/"));
  const pdfs = b.files.filter((f) => f.type === "application/pdf");

  return (
    <Container className="mt-8 max-w-3xl">
      <NewsTabs active="bulletin" />
      <Link href="/news?tab=bulletin" className="mt-4 inline-block text-sm text-gray-500 hover:text-brand-700">
        ← 주보 목록
      </Link>
      <article className="mt-4">
        <p className="text-sm font-medium text-accent-700">{formatDate(kstIso(b.bulletin_date))}</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">{b.title || "주보"}</h1>

        {pdfs.length > 0 && (
          <ul className="mt-5 space-y-2">
            {pdfs.map((f) => (
              <li key={f.path}>
                <a
                  href={bulletinFileUrl(f.path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-3 font-medium text-brand-700 hover:bg-brand-50"
                >
                  📄 {f.name} <span className="ml-auto text-sm text-gray-500">열기 ↗</span>
                </a>
              </li>
            ))}
          </ul>
        )}

        {images.length > 0 && (
          <div className="mt-5 space-y-4">
            {images.map((f) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={f.path} src={bulletinFileUrl(f.path)} alt={`${b.title || "주보"} ${f.name}`} className="w-full rounded-xl border border-gray-100" loading="lazy" />
            ))}
          </div>
        )}

        {b.body && <div className="mt-6 whitespace-pre-line border-t border-gray-100 pt-6 leading-8 text-gray-800">{b.body}</div>}
      </article>
    </Container>
  );
}
