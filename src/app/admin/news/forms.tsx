"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import { saveBulletin, saveNotice } from "@/lib/actions/news";
import { createClient } from "@/lib/supabase/client";
import { Button, Field, Notice as NoticeBox, inputClass } from "@/components/ui";
import { REPEAT_OPTIONS, WEEKDAY_LABELS } from "@/lib/popupSchedule";
import type { Bulletin, BulletinFile, Notice, PopupRepeat } from "@/lib/types";

export function NoticeForm({ notice }: { notice: Notice | null }) {
  const [state, action, pending] = useActionState(saveNotice, null);
  const [popup, setPopup] = useState(notice?.popup ?? false);
  const [repeat, setRepeat] = useState<PopupRepeat>(notice?.popup_repeat ?? "daily");
  const [dates, setDates] = useState<string[]>(notice?.popup_dates ?? []);
  const [pick, setPick] = useState("");
  return (
    <form action={action} className="space-y-5">
      {notice && <input type="hidden" name="id" value={notice.id} />}
      <Field label="제목" required>
        <input name="title" defaultValue={notice?.title ?? ""} required maxLength={100} className={inputClass} />
      </Field>
      <Field label="내용">
        <textarea name="body" defaultValue={notice?.body ?? ""} rows={12} maxLength={10000} className={`${inputClass} leading-7`} />
      </Field>
      <div className="space-y-3 rounded-xl bg-gray-50 p-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="pinned" defaultChecked={notice?.pinned} className="h-4 w-4 accent-brand-600" />
          목록 맨 위에 고정
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="popup" checked={popup} onChange={(e) => setPopup(e.target.checked)} className="h-4 w-4 accent-brand-600" />
          첫 화면에 팝업으로 띄우기 <span className="text-gray-500">(오늘의 묵상 팝업을 닫은 뒤에 보입니다)</span>
        </label>
        {popup && (
          <div className="ml-6 space-y-4 border-l-2 border-brand-100 pl-4">
            {/* 기간 */}
            <div>
              <p className="mb-1 font-semibold text-gray-800">기간</p>
              <div className="flex flex-wrap items-center gap-2">
                <input type="date" name="popup_start" defaultValue={notice?.popup_start ?? ""} aria-label="팝업 시작일" className={`${inputClass} w-auto py-1.5`} />
                <span>~</span>
                <input type="date" name="popup_until" defaultValue={notice?.popup_until ?? ""} aria-label="팝업 종료일" className={`${inputClass} w-auto py-1.5`} />
              </div>
              <p className="mt-1 text-xs text-gray-500">시작일을 비우면 지금부터, 종료일을 비우면 끌 때까지 계속</p>
            </div>

            {/* 반복 */}
            <div>
              <p className="mb-1 font-semibold text-gray-800">반복</p>
              <div className="flex flex-wrap gap-2">
                {REPEAT_OPTIONS.map((o) => (
                  <label
                    key={o.value}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 ${repeat === o.value ? "border-brand-400 bg-brand-50 font-semibold text-brand-800" : "border-gray-200 bg-white"}`}
                  >
                    <input type="radio" name="popup_repeat" value={o.value} checked={repeat === o.value} onChange={() => setRepeat(o.value)} className="sr-only" />
                    {o.label}
                  </label>
                ))}
              </div>

              {repeat === "daily" && <p className="mt-2 text-xs text-gray-500">기간 안에서 매일 띄웁니다.</p>}

              {repeat === "weekly" && (
                <div className="mt-2">
                  <p className="mb-1 text-xs text-gray-500">띄울 요일 (여러 개 선택 가능)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAY_LABELS.map((w, i) => (
                      <label key={w} className="cursor-pointer">
                        <input type="checkbox" name="popup_weekdays" value={i} defaultChecked={notice?.popup_weekdays?.includes(i)} className="peer sr-only" />
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white peer-checked:border-brand-500 peer-checked:bg-brand-600 peer-checked:text-white ${i === 0 ? "text-accent-700" : ""}`}
                        >
                          {w}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {repeat === "monthly" && (
                <div className="mt-2">
                  <p className="mb-1 text-xs text-gray-500">매월 띄울 날짜 (여러 개 선택 가능 · 그 달에 없는 날짜는 건너뜀)</p>
                  <div className="grid max-w-xs grid-cols-7 gap-1">
                    {Array.from({ length: 31 }, (_, k) => k + 1).map((d) => (
                      <label key={d} className="cursor-pointer">
                        <input type="checkbox" name="popup_monthdays" value={d} defaultChecked={notice?.popup_monthdays?.includes(d)} className="peer sr-only" />
                        <span className="flex h-8 items-center justify-center rounded-md border border-gray-200 bg-white text-xs peer-checked:border-brand-500 peer-checked:bg-brand-600 peer-checked:text-white">
                          {d}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {repeat === "custom" && (
                <div className="mt-2">
                  <input type="hidden" name="popup_dates" value={dates.join(",")} />
                  <div className="flex flex-wrap items-center gap-2">
                    <input type="date" value={pick} onChange={(e) => setPick(e.target.value)} aria-label="추가할 날짜" className={`${inputClass} w-auto py-1.5`} />
                    <button
                      type="button"
                      onClick={() => {
                        if (pick && !dates.includes(pick)) setDates([...dates, pick].sort());
                        setPick("");
                      }}
                      className="rounded-lg border border-brand-300 bg-white px-3 py-1.5 font-semibold text-brand-700 hover:bg-brand-50"
                    >
                      + 날짜 추가
                    </button>
                  </div>
                  {dates.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {dates.map((d) => (
                        <span key={d} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-800">
                          {d}
                          <button type="button" onClick={() => setDates(dates.filter((x) => x !== d))} aria-label={`${d} 빼기`} className="text-brand-500 hover:text-red-600">
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-gray-500">팝업을 띄울 날짜를 하나씩 추가하세요.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <NoticeBox state={state} />
      <Button type="submit" disabled={pending} className="px-6 py-3">
        {pending ? "저장 중…" : "저장"}
      </Button>
    </form>
  );
}

const ACCEPT = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export function BulletinForm({ bulletin, defaultDate }: { bulletin: Bulletin | null; defaultDate: string }) {
  const [state, action, pending] = useActionState(saveBulletin, null);
  const [date, setDate] = useState(bulletin?.bulletin_date ?? defaultDate);
  const [files, setFiles] = useState<BulletinFile[]>(bulletin?.files ?? []);
  const [removed, setRemoved] = useState<string[]>([]);
  const [uploading, setUploading] = useState("");
  const [uploadError, setUploadError] = useState("");

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    setUploadError("");
    const list = Array.from(e.target.files ?? []);
    e.target.value = "";
    const supabase = createClient();
    if (!supabase) return setUploadError("회원 기능이 설정되지 않았습니다.");
    for (const file of list) {
      if (!ACCEPT.includes(file.type)) {
        setUploadError(`${file.name}: 이미지(JPG·PNG·WEBP)나 PDF만 올릴 수 있습니다.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        setUploadError(`${file.name}: 10MB 이하 파일만 올릴 수 있습니다.`);
        continue;
      }
      setUploading(file.name);
      const ext = (file.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
      const path = `${date || "undated"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("bulletins").upload(path, file, { contentType: file.type });
      if (error) setUploadError(`${file.name}: 올리지 못했습니다 (${error.message})`);
      else setFiles((prev) => [...prev, { path, name: file.name, type: file.type }]);
    }
    setUploading("");
  };

  const move = (i: number, d: -1 | 1) =>
    setFiles((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <form action={action} className="space-y-5">
      {bulletin && <input type="hidden" name="id" value={bulletin.id} />}
      <input type="hidden" name="files" value={JSON.stringify(files)} />
      <input type="hidden" name="removed" value={removed.join("\n")} />
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <Field label="주일 날짜" required>
          <input type="date" name="bulletin_date" value={date} onChange={(e) => setDate(e.target.value)} required className={inputClass} />
        </Field>
        <Field label="제목" hint="비우면 '주보'로 표시">
          <input name="title" defaultValue={bulletin?.title ?? ""} maxLength={100} placeholder="예: 대림절 둘째 주일" className={inputClass} />
        </Field>
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-gray-700">주보 파일 (이미지·PDF, 여러 개 가능)</p>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-brand-300 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-100">
          {uploading ? `올리는 중… ${uploading}` : "+ 파일 선택"}
          <input type="file" multiple accept={ACCEPT.join(",")} onChange={onFiles} disabled={!!uploading} className="sr-only" />
        </label>
        {uploadError && <p className="mt-2 text-sm text-red-600">{uploadError}</p>}
        {files.length > 0 && (
          <ul className="mt-3 divide-y divide-gray-100 rounded-xl border border-gray-200">
            {files.map((f, i) => (
              <li key={f.path} className="flex items-center gap-2 px-3 py-2 text-sm">
                <span>{f.type === "application/pdf" ? "📄" : "🖼"}</span>
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <button type="button" onClick={() => move(i, -1)} className="rounded px-1.5 text-gray-500 hover:bg-gray-100" aria-label="위로">
                  ↑
                </button>
                <button type="button" onClick={() => move(i, 1)} className="rounded px-1.5 text-gray-500 hover:bg-gray-100" aria-label="아래로">
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFiles((prev) => prev.filter((x) => x.path !== f.path));
                    setRemoved((prev) => [...prev, f.path]);
                  }}
                  className="rounded px-1.5 text-red-600 hover:bg-red-50"
                >
                  빼기
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Field label="본문 (선택)" hint="파일 없이 글로만 올려도 됩니다">
        <textarea name="body" defaultValue={bulletin?.body ?? ""} rows={10} maxLength={20000} className={`${inputClass} leading-7`} />
      </Field>
      <NoticeBox state={state} />
      <Button type="submit" disabled={pending || !!uploading} className="px-6 py-3">
        {pending ? "저장 중…" : "저장"}
      </Button>
    </form>
  );
}
