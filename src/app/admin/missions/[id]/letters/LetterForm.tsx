"use client";

import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { saveLetter } from "@/lib/actions/letters";
import { createClient } from "@/lib/supabase/client";
import { Button, Field, Notice, inputClass } from "@/components/ui";
import type { LetterFile } from "@/lib/letters";

const ACCEPT = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export default function LetterForm({ missionId, today }: { missionId: string; today: string }) {
  const [state, action, pending] = useActionState(saveLetter, null);
  const [files, setFiles] = useState<LetterFile[]>([]);
  const [uploading, setUploading] = useState("");
  const [err, setErr] = useState("");
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      setFiles([]);
      router.refresh();
    }
  }, [state, router]);

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    setErr("");
    const list = Array.from(e.target.files ?? []);
    e.target.value = "";
    const supabase = createClient();
    if (!supabase) return setErr("회원 기능이 설정되지 않았습니다.");
    for (const file of list) {
      if (!ACCEPT.includes(file.type)) {
        setErr(`${file.name}: PDF나 사진(JPG·PNG)만 올릴 수 있습니다.`);
        continue;
      }
      if (file.size > 20 * 1024 * 1024) {
        setErr(`${file.name}: 20MB 이하 파일만 올릴 수 있습니다.`);
        continue;
      }
      setUploading(file.name);
      const ext = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `admin/${missionId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("mission-letters").upload(path, file, { contentType: file.type });
      if (error) setErr(`${file.name}: 올리지 못했습니다 (${error.message})`);
      else setFiles((prev) => [...prev, { path, name: file.name, type: file.type }]);
    }
    setUploading("");
  };

  return (
    <form ref={ref} action={action} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
      <input type="hidden" name="mission_id" value={missionId} />
      <input type="hidden" name="files" value={JSON.stringify(files)} />
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <Field label="편지 날짜" required>
          <input type="date" name="letter_date" defaultValue={today} required className={inputClass} />
        </Field>
        <Field label="제목" hint="비우면 '기도편지'로 표시">
          <input name="title" maxLength={200} placeholder="예: 2026년 12월 기도편지" className={inputClass} />
        </Field>
      </div>
      <div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-brand-300 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-100">
          {uploading ? `올리는 중… ${uploading}` : "+ 편지 파일 선택 (PDF·사진)"}
          <input type="file" multiple accept={ACCEPT.join(",")} onChange={onFiles} disabled={!!uploading} className="sr-only" />
        </label>
        {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
        {files.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm text-gray-700">
            {files.map((f) => (
              <li key={f.path}>📄 {f.name}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || !!uploading || files.length === 0}>
          {pending ? "저장 중…" : "기도편지 올리기"}
        </Button>
        <Notice state={state} />
      </div>
    </form>
  );
}
