"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import { saveAlbum } from "@/lib/actions/news";
import { createClient } from "@/lib/supabase/client";
import { Button, Field, Notice as NoticeBox, inputClass } from "@/components/ui";
import type { PhotoAlbum } from "@/lib/types";

const ACCEPT = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const MAX_SIDE = 1920; // 긴 변 최대 픽셀

/** 휴대폰 사진은 크기가 커서, 올리기 전에 긴 변 1920px JPEG로 줄임 */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (blob) return blob;
  } catch {
    /* 브라우저가 못 읽는 형식이면 원본 그대로 */
  }
  return file;
}

type Photo = { path: string; url: string };

export default function AlbumForm({
  album,
  defaultDate,
  previews,
}: {
  album: PhotoAlbum | null;
  defaultDate: string;
  previews: Record<string, string>; // 이미 있는 사진의 미리보기 주소
}) {
  const [state, action, pending] = useActionState(saveAlbum, null);
  const [date, setDate] = useState(album?.album_date ?? defaultDate);
  const [membersOnly, setMembersOnly] = useState(album?.members_only ?? false);
  const [photos, setPhotos] = useState<Photo[]>((album?.photos ?? []).map((p) => ({ path: p.path, url: previews[p.path] ?? "" })));
  const [removed, setRemoved] = useState<string[]>([]);
  const [uploading, setUploading] = useState("");
  const [uploadError, setUploadError] = useState("");
  const bucket = membersOnly ? "albums-private" : "albums";

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    setUploadError("");
    const list = Array.from(e.target.files ?? []);
    e.target.value = "";
    const supabase = createClient();
    if (!supabase) return setUploadError("회원 기능이 설정되지 않았습니다.");
    let n = 0;
    for (const file of list) {
      n += 1;
      if (!ACCEPT.includes(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
        setUploadError(`${file.name}: 사진 파일(JPG·PNG·WEBP)만 올릴 수 있습니다.`);
        continue;
      }
      setUploading(`${n}/${list.length}`);
      const blob = await shrink(file);
      const type = blob.type || "image/jpeg";
      const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
      if (blob.size > 10 * 1024 * 1024) {
        setUploadError(`${file.name}: 사진이 너무 큽니다 (10MB 이하).`);
        continue;
      }
      const path = `${date || "undated"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: type });
      if (error) setUploadError(`${file.name}: 올리지 못했습니다 (${error.message})`);
      else setPhotos((prev) => [...prev, { path, url: URL.createObjectURL(blob) }]);
    }
    setUploading("");
  };

  const move = (i: number, d: -1 | 1) =>
    setPhotos((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <form action={action} className="space-y-5">
      {album && <input type="hidden" name="id" value={album.id} />}
      <input type="hidden" name="photos" value={JSON.stringify(photos.map((p) => ({ path: p.path })))} />
      <input type="hidden" name="removed" value={removed.join("\n")} />

      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <Field label="날짜" required>
          <input type="date" name="album_date" value={date} onChange={(e) => setDate(e.target.value)} required className={inputClass} />
        </Field>
        <Field label="제목" required>
          <input name="title" defaultValue={album?.title ?? ""} maxLength={200} required placeholder="예: 성탄절 예배" className={inputClass} />
        </Field>
      </div>

      <label className={`flex items-start gap-2 text-sm ${album || photos.length ? "text-gray-500" : "text-gray-700"}`}>
        <input
          type="checkbox"
          name="members_only"
          checked={membersOnly}
          onChange={(e) => setMembersOnly(e.target.checked)}
          disabled={!!album || photos.length > 0}
          className="mt-0.5"
        />
        <span>
          새가족 사진 (승인된 성도만 보기)
          <span className="block text-xs text-gray-400">
            {album ? "공개 범위는 처음 만들 때 정해지며 바꿀 수 없습니다." : "사진을 올리기 전에 정해 주세요. 올린 뒤에는 바꿀 수 없습니다."}
          </span>
        </span>
      </label>
      {membersOnly && <input type="hidden" name="members_only" value="on" />}

      <div>
        <p className="mb-1 text-sm font-medium text-gray-700">사진 (여러 장 한꺼번에 고를 수 있음, 첫 사진이 표지)</p>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-brand-300 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-100">
          {uploading ? `올리는 중… ${uploading}` : "+ 사진 선택"}
          <input type="file" multiple accept="image/*" onChange={onFiles} disabled={!!uploading} className="sr-only" />
        </label>
        {uploadError && <p className="mt-2 text-sm text-red-600">{uploadError}</p>}
        {photos.length > 0 && (
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {photos.map((p, i) => (
              <li key={p.path} className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                <div className="relative aspect-square">
                  {p.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs text-gray-400">사진</span>
                  )}
                  {i === 0 && <span className="absolute left-1 top-1 rounded bg-accent-500 px-1.5 text-[10px] font-bold text-white">표지</span>}
                </div>
                <div className="flex justify-between px-1 py-0.5 text-xs">
                  <button type="button" onClick={() => move(i, -1)} className="rounded px-1 text-gray-500 hover:bg-gray-100" aria-label="앞으로">
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotos((prev) => prev.filter((x) => x.path !== p.path));
                      setRemoved((prev) => [...prev, p.path]);
                    }}
                    className="rounded px-1 text-red-600 hover:bg-red-50"
                  >
                    빼기
                  </button>
                  <button type="button" onClick={() => move(i, 1)} className="rounded px-1 text-gray-500 hover:bg-gray-100" aria-label="뒤로">
                    →
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-gray-400">사진은 올릴 때 알맞은 크기로 줄여서 저장합니다. 총 {photos.length}장</p>
      </div>

      <NoticeBox state={state} />
      <Button type="submit" disabled={pending || !!uploading} className="px-6 py-3">
        {pending ? "저장 중…" : "저장"}
      </Button>
    </form>
  );
}
