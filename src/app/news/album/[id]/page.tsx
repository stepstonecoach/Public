import Link from "next/link";
import { notFound } from "next/navigation";
import AlbumViewer from "@/components/AlbumViewer";
import Container from "@/components/Container";
import { getAlbum } from "@/lib/albums";

export const dynamic = "force-dynamic";

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await getAlbum(id);
  if (!a) notFound();
  return (
    <Container className="mt-8 max-w-5xl">
      <Link href="/news?tab=album" className="text-sm text-gray-500 hover:text-brand-700">
        ← 그레이스 사진첩
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-gray-900">{a.title}</h1>
      <p className="mt-1 text-sm text-gray-500">
        {a.album_date.replaceAll("-", ".")} · 사진 {a.urls.length}장
      </p>
      <AlbumViewer title={a.title} urls={a.urls} />
    </Container>
  );
}
