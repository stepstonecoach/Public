"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fillScripture, saveBibleVerses } from "@/lib/actions/bible";
import { parseBibleText, type Verse } from "@/lib/bibleText";
import { Button, Notice, inputClass } from "@/components/ui";

const CHUNK = 800;

/** 파일 글자 읽기 — UTF-8 이 아니면 한글 윈도우 형식(EUC-KR/CP949)으로 다시 읽음 */
async function readText(f: File): Promise<string> {
  const buf = await f.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder("euc-kr").decode(buf);
  }
}

/** 개역개정 본문 파일 등록 + 본문 범위대로 '본문 내용' 자동 채우기 */
export default function BibleFill({ status, month }: { status: { verses: number; books: number }; month: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [count, setCount] = useState(status);
  const [state, action, pending] = useActionState(fillScripture, null);

  useEffect(() => {
    if (state?.message) router.refresh();
  }, [state, router]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const all: Verse[] = [];
      const seen: string[] = [];
      for (const f of Array.from(files)) {
        setMsg(`${f.name} 읽는 중…`);
        const text = await readText(f);
        const found = parseBibleText(text);
        all.push(...found);
        seen.push(`${f.name}: ${found.length.toLocaleString()}절 (앞부분: ${text.replace(/\s+/g, " ").trim().slice(0, 30)}…)`);
      }
      if (all.length < 100) {
        setMsg(`성경 본문을 찾지 못했습니다. '창1:1태초에…'처럼 절 표시가 붙은 개역개정 텍스트 파일인지 확인해 주세요. [${seen.join(" / ")}]`);
        return;
      }
      let saved = 0;
      for (let i = 0; i < all.length; i += CHUNK) {
        const r = await saveBibleVerses(all.slice(i, i + CHUNK));
        if (!r.ok) {
          setMsg(`저장 중 오류: ${r.message}`);
          return;
        }
        saved += r.saved;
        setMsg(`저장하는 중… ${saved.toLocaleString()} / ${all.length.toLocaleString()}절`);
      }
      const books = new Set(all.map((v) => v.book)).size;
      setCount((c) => ({ verses: Math.max(c.verses, saved), books: Math.max(c.books, books) }));
      setMsg(`${books}권 ${saved.toLocaleString()}절을 등록했습니다. 아래에서 본문 내용을 채우세요.`);
    } finally {
      setBusy(false);
    }
  }

  const ready = count.verses > 0;
  return (
    <section className="mt-10 rounded-2xl border border-leaf-500/40 bg-leaf-100/40 p-5">
      <h2 className="font-bold text-gray-900">개역개정 본문 자동 채우기</h2>
      <p className="mt-1 text-sm text-gray-600">
        대한성서공회에서 받은 개역개정 파일을 한 번 등록해 두면, 날짜별 본문 범위에 맞춰 &apos;본문 내용&apos;이 자동으로 채워집니다. 소제목과 각주는 빼고, 절이
        이어지게 들어갑니다. 등록한 성경 전체는 관리자만 볼 수 있고, 사이트에는 그날 범위만 보입니다.
      </p>

      <div className="mt-4 rounded-xl bg-white p-4">
        <p className="text-sm font-semibold text-gray-800">
          1. 개역개정 파일 등록{" "}
          <span className="font-normal text-gray-500">
            {ready ? `— 지금 ${count.books}권 ${count.verses.toLocaleString()}절 등록됨` : "— 아직 등록 안 됨"}
          </span>
        </p>
        <input
          type="file"
          accept=".txt,text/plain"
          multiple
          disabled={busy}
          onChange={(e) => upload(e.target.files)}
          className="mt-2 block text-sm file:mr-3 file:rounded-md file:border-0 file:bg-leaf-500 file:px-3 file:py-1.5 file:text-white"
        />
        <p className="mt-1 text-xs text-gray-500">구약·신약 파일 두 개를 함께 고르세요. (다시 올리면 같은 절은 새 내용으로 바뀝니다)</p>
        {msg && <p className={`mt-2 text-sm ${busy ? "text-brand-700" : "text-gray-700"}`}>{msg}</p>}
      </div>

      <form action={action} className="mt-3 rounded-xl bg-white p-4">
        <p className="text-sm font-semibold text-gray-800">2. 본문 범위대로 본문 내용 채우기</p>
        <div className="mt-2 flex flex-wrap items-end gap-2 text-sm">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-gray-700">시작일</span>
            <input type="date" name="from" defaultValue={`${month}-01`} required className={`${inputClass} py-1.5`} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-gray-700">종료일</span>
            <input type="date" name="to" defaultValue={`${Number(month.slice(0, 4)) + 1}-12-31`} required className={`${inputClass} py-1.5`} />
          </label>
          <label className="flex items-center gap-1.5 pb-2 text-gray-700">
            <input type="checkbox" name="overwrite" />
            이미 넣은 본문도 새로 바꾸기
          </label>
          <Button type="submit" disabled={pending || !ready} className="ml-auto">
            {pending ? "채우는 중…" : "본문 내용 채우기"}
          </Button>
        </div>
        <div className="mt-2">
          <Notice state={state} />
        </div>
      </form>
    </section>
  );
}
