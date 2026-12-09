"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { importReadings } from "@/lib/actions/admin";
import { importReadingsExcel, savePlan } from "@/lib/actions/readingsPlan";
import { parseCalendarWords, type OcrWord } from "@/lib/readingOcr";
import { Button, Notice, Textarea, inputClass } from "@/components/ui";

const TESSERACT_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

type TesseractWorker = {
  setParameters: (p: Record<string, string>) => Promise<unknown>;
  recognize: (img: Blob) => Promise<{ data: { words: { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }[] } }>;
  terminate: () => Promise<unknown>;
};
declare global {
  interface Window {
    Tesseract?: { createWorker: (lang: string, oem?: number, opts?: Record<string, unknown>) => Promise<TesseractWorker> };
  }
}

function loadTesseract(): Promise<NonNullable<Window["Tesseract"]>> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = TESSERACT_URL;
    s.async = true;
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error("load")));
    s.onerror = () => reject(new Error("load"));
    document.head.appendChild(s);
  });
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 묵상 계획표 등록 + 한 달 엑셀 입력 */
export default function ImportForm({ month }: { month: string }) {
  return (
    <div className="mt-10 space-y-6">
      <PlanUpload month={month} />
      <MonthExcel month={month} />
    </div>
  );
}

/** 1) 묵상 계획표 스크린샷 → 본문 범위 */
function PlanUpload({ month }: { month: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(savePlan, null);
  const [planMonth, setPlanMonth] = useState(month);
  const [preview, setPreview] = useState<string | null>(null);
  const [rows, setRows] = useState<{ day: number; reference: string }[]>([]);
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setPlanMonth(month), [month]);
  useEffect(() => {
    if (state?.ok) {
      setRows([]);
      setPreview(null);
      setStatus("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    }
  }, [state, router]);

  async function recognize(file: Blob) {
    if (!file.type.startsWith("image/")) {
      setStatus("사진(이미지) 파일만 올릴 수 있습니다.");
      return;
    }
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
    setRows([]);
    setBusy(true);
    setStatus("글자 인식 프로그램을 불러오는 중… (처음 한 번은 10~20초 걸립니다)");
    let worker: TesseractWorker | null = null;
    try {
      const T = await loadTesseract();
      worker = await T.createWorker("kor+eng", 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === "recognizing text") setStatus(`글자를 읽는 중… ${Math.round(m.progress * 100)}%`);
        },
      });
      await worker.setParameters({ tessedit_pageseg_mode: "11" });
      const { data } = await worker.recognize(file);
      const words: OcrWord[] = data.words
        .filter((w) => w.text.trim() && w.confidence > 0)
        .map((w) => ({ text: w.text, ...w.bbox }));
      const parsed = parseCalendarWords(words);
      setRows(parsed);
      setStatus(
        parsed.length
          ? `${parsed.length}일을 읽었습니다. 아래 표를 사진과 비교해 틀린 곳은 고친 뒤 저장하세요.`
          : "날짜와 본문을 찾지 못했습니다. 달력 부분만 잘라서 더 크게 캡처해 다시 올려 주세요.",
      );
    } catch {
      setStatus("글자 인식 프로그램을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.");
    } finally {
      await worker?.terminate().catch(() => {});
      setBusy(false);
    }
  }

  const [yy, mm] = planMonth.split("-").map(Number);
  const lastDay = yy && mm ? new Date(yy, mm, 0).getDate() : 31;
  const payload = JSON.stringify(
    rows.filter((r) => r.day <= lastDay && r.reference.trim()).map((r) => ({ date: `${planMonth}-${pad(r.day)}`, reference: r.reference })),
  );

  return (
    <section
      className="rounded-2xl border border-brand-200 bg-brand-50/40 p-5"
      onPaste={(e) => {
        const f = Array.from(e.clipboardData.files).find((x) => x.type.startsWith("image/"));
        if (f) {
          e.preventDefault();
          recognize(f);
        }
      }}
    >
      <h2 className="font-bold text-gray-900">묵상 계획표 등록</h2>
      <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-gray-600">
        <li>
          매일성경 앱이나 홈페이지의 <b>월간 묵상 계획표(달력)</b>를 스크린샷으로 찍습니다. 날짜 숫자와 그 아래 성경 이름·본문 범위
          (예: <span className="whitespace-nowrap">13 / 이사야 / 50:4 - 51:8</span>)가 함께 보이게 찍어 주세요.
        </li>
        <li>어느 달의 계획표인지 고르고, 사진을 올립니다. (캡처 후 이 상자를 누르고 Ctrl+V로 붙여넣어도 됩니다)</li>
        <li>읽어 낸 결과를 확인하고 틀린 곳을 고쳐 저장하면 날짜별 본문 범위가 바뀝니다. 이미 입력한 본문 내용과 해설은 그대로입니다.</li>
      </ol>
      <p className="mt-2 text-xs text-gray-500">한 달이 두 장에 나뉘어 있으면 한 장씩 차례로 올려 저장하세요.</p>

      <div className="mt-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-gray-700">계획표 달</span>
          <input type="month" value={planMonth} onChange={(e) => setPlanMonth(e.target.value)} required className={`${inputClass} py-1.5`} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-gray-700">계획표 스크린샷</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) recognize(f);
            }}
            className="block text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-white"
          />
        </label>
      </div>

      {status && <p className={`mt-3 text-sm ${busy ? "text-brand-700" : "text-gray-700"}`}>{status}</p>}

      {(preview || rows.length > 0) && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="올린 계획표" className="max-h-96 w-full rounded-lg border border-gray-200 object-contain bg-white" />
          )}
          {rows.length > 0 && (
            <form action={action} className="space-y-3">
              <input type="hidden" name="rows" value={payload} />
              <div className="max-h-96 overflow-y-auto rounded-lg border border-gray-200 bg-white">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-gray-50 text-gray-600">
                    <tr>
                      <th className="w-24 px-3 py-2 text-left font-semibold">날짜</th>
                      <th className="px-3 py-2 text-left font-semibold">본문 범위</th>
                      <th className="w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {rows.map((r, i) => (
                      <tr key={i} className={r.day > lastDay ? "opacity-40" : ""}>
                        <td className="px-3 py-1.5">
                          <input
                            type="number"
                            min={1}
                            max={31}
                            value={r.day}
                            onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, day: Number(e.target.value) } : x)))}
                            className="w-14 rounded border border-gray-200 px-1.5 py-1"
                          />
                          <span className="ml-1 text-gray-500">일</span>
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            value={r.reference}
                            onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, reference: e.target.value } : x)))}
                            className="w-full rounded border border-gray-200 px-2 py-1"
                          />
                        </td>
                        <td className="pr-2 text-right">
                          <button
                            type="button"
                            aria-label="이 줄 빼기"
                            onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                            className="text-gray-400 hover:text-red-600"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={pending || busy}>
                  {pending ? "저장 중…" : `${yy}년 ${mm}월 본문 범위 저장`}
                </Button>
                <button
                  type="button"
                  onClick={() => setRows((rs) => [...rs, { day: Math.min(lastDay, (rs[rs.length - 1]?.day ?? 0) + 1), reference: "" }])}
                  className="text-sm text-brand-700 hover:underline"
                >
                  + 줄 추가
                </button>
              </div>
            </form>
          )}
        </div>
      )}
      <div className="mt-3">
        <Notice state={state} />
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-gray-500">사진 대신 글로 붙여넣기</summary>
        <TextImport />
      </details>
    </section>
  );
}

function TextImport() {
  const router = useRouter();
  const [state, action, pending] = useActionState(importReadings, null);
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);
  return (
    <form action={action} className="mt-2">
      <p className="text-gray-500">
        한 줄에 하루씩 <code className="rounded bg-gray-100 px-1">날짜 본문범위</code> 형식으로 붙여넣으세요.
      </p>
      <Textarea name="lines" rows={4} className="mt-2 font-mono text-sm" placeholder={"2027-01-01\t창세기 1:1-13\n2027-01-02\t창세기 1:14-25"} />
      <div className="mt-2 flex items-center gap-3">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "등록 중…" : "등록"}
        </Button>
        <div className="flex-1">
          <Notice state={state} />
        </div>
      </div>
    </form>
  );
}

/** 2) 본문 내용·해설을 한 달 단위 엑셀로 */
function MonthExcel({ month }: { month: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(importReadingsExcel, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <section className="rounded-2xl border border-accent-300 bg-accent-100/30 p-5">
      <h2 className="font-bold text-gray-900">본문 해설 엑셀로 한 달 입력</h2>
      <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-gray-600">
        <li>달을 골라 양식을 내려받습니다. 날짜 · 본문 범위 · 본문 해설 칸이 있고, 지금 입력된 해설이 채워져 있습니다.</li>
        <li>&apos;본문 해설&apos; 칸만 채워 저장합니다. 날짜와 본문 범위는 고칠 수 없게 잠겨 있습니다. 해설 담당자에게 이 파일을 보내 받아도 됩니다.</li>
        <li>아래에서 파일을 올리면 해설이 한꺼번에 반영됩니다. 빈 칸은 바꾸지 않습니다. (본문 내용은 위 &apos;개역개정 본문 자동 채우기&apos;로 채워집니다)</li>
      </ol>

      <form method="get" action="/admin/readings/template" className="mt-4 flex flex-wrap items-end gap-2 text-sm">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-gray-700">달</span>
          <input type="month" name="month" defaultValue={month} required className={`${inputClass} py-1.5`} />
        </label>
        <Button type="submit" variant="secondary">
          ⬇ 엑셀 양식 다운로드
        </Button>
      </form>

      <form ref={ref} action={action} className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <input
          type="file"
          name="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          required
          className="block text-sm file:mr-3 file:rounded-md file:border-0 file:bg-accent-500 file:px-3 file:py-1.5 file:text-white"
        />
        <Button type="submit" disabled={pending}>
          {pending ? "올리는 중…" : "⬆ 엑셀 올려 반영"}
        </Button>
      </form>
      <div className="mt-3">
        <Notice state={state} />
      </div>
    </section>
  );
}
