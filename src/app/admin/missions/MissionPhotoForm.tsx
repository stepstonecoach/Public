"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { setMissionPhoto } from "@/lib/actions/admin";
import { createClient } from "@/lib/supabase/client";

const MAX_SIDE = 1600; // 긴 변 최대 픽셀

/** 올리기 전에 긴 변 1600px JPEG 로 줄임 */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // 투명 PNG 배경
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
    if (blob) return blob;
  } catch {
    /* 못 읽는 형식이면 원본 */
  }
  return file;
}

/** 협력선교사 가정 사진 (비공개 저장소 — 승인 성도만 협력선교사 페이지에서 봄) */
export default function MissionPhotoForm({ missionId, name, url }: { missionId: string; name: string; url: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMsg("");
    if (!/^image\//.test(file.type)) return setMsg("사진 파일(JPG·PNG·WEBP)만 올릴 수 있습니다.");
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const blob = await shrink(file);
    const type = blob.type || "image/jpeg";
    const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
    const path = `${missionId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("mission-photos").upload(path, blob, { contentType: type });
    if (error) {
      setBusy(false);
      return setMsg(`올리지 못했습니다 (${error.message})`);
    }
    const r = await setMissionPhoto(missionId, path);
    setBusy(false);
    setMsg(r?.message ?? "");
    router.refresh();
  };

  const onRemove = async () => {
    if (!confirm(`${name} 가정 사진을 지울까요?`)) return;
    setBusy(true);
    const r = await setMissionPhoto(missionId, null);
    setBusy(false);
    setMsg(r?.message ?? "");
    router.refresh();
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-gray-50 p-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`${name} 선교사 가정`} className="h-20 w-28 rounded-lg object-cover" />
      ) : (
        <span className="flex h-20 w-28 items-center justify-center rounded-lg bg-white text-xs text-gray-400">사진 없음</span>
      )}
      <div className="space-y-1.5">
        <p className="text-sm font-semibold text-gray-800">선교사 가정 사진</p>
        <p className="text-xs text-gray-500">협력선교사 페이지에서 승인된 성도에게만 보입니다.</p>
        <div className="flex items-center gap-2">
          <label className="cursor-pointer rounded-lg border border-brand-300 bg-white px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            {busy ? "올리는 중…" : url ? "사진 바꾸기" : "사진 올리기"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} disabled={busy} aria-label={`${name} 가정 사진 파일`} />
          </label>
          {url && (
            <button type="button" onClick={onRemove} disabled={busy} className="text-xs text-gray-400 hover:text-red-600">
              사진 지우기
            </button>
          )}
          {msg && <span className="text-sm text-gray-600">{msg}</span>}
        </div>
      </div>
    </div>
  );
}
