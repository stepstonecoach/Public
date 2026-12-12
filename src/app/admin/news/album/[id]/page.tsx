import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { deleteAlbum } from "@/lib/actions/news";
import { requireAdmin } from "@/lib/auth";
import { todayKST } from "@/lib/meditations";
import { isUuid } from "@/lib/news";
import { SUPABASE_URL } from "@/lib/supabase/env";
import type { PhotoAlbum } from "@/lib/types";
import AlbumForm from "../../AlbumForm";

const publicUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/albums/${path.split("/").map(encodeURIComponent).join("/")}`;

export default async function AdminAlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  let album: PhotoAlbum | null = null;
  const previews: Record<string, string> = {};
  if (id !== "new") {
    if (!isUuid(id)) notFound();
    const { data } = await supabase.from("photo_albums").select("*").eq("id", id).maybeSingle();
    album = data as PhotoAlbum | null;
    if (!album) notFound();
    const paths = album.photos.map((p) => p.path);
    if (album.members_only) {
      const { data: signed } = await supabase.storage.from("albums-private").createSignedUrls(paths, 3600);
      for (const s of signed ?? []) if (s.path && s.signedUrl) previews[s.path] = s.signedUrl;
    } else {
      for (const p of paths) previews[p] = publicUrl(p);
    }
  }

  return (
    <Container className="mt-8 max-w-3xl">
      <Link href="/admin/news?tab=album" className="text-sm text-gray-500 hover:text-brand-700">
        ← 교회 소식 관리
      </Link>
      <div className="mt-3 mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{album ? "사진첩 수정" : "새 사진첩"}</h1>
        {album && (
          <details className="relative">
            <summary className="cursor-pointer list-none rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">삭제</summary>
            <form action={deleteAlbum} className="absolute right-0 z-10 mt-1 w-64 rounded-xl border border-red-100 bg-white p-3 text-sm shadow-lg">
              <input type="hidden" name="id" value={album.id} />
              <p className="text-gray-700">사진첩과 사진 {album.photos.length}장을 모두 삭제할까요? 되돌릴 수 없습니다.</p>
              <button className="mt-2 w-full rounded-lg bg-red-600 py-2 font-semibold text-white">삭제</button>
            </form>
          </details>
        )}
      </div>
      <AlbumForm album={album} defaultDate={todayKST()} previews={previews} />
    </Container>
  );
}
