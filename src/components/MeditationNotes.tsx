"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import MeditationPanel from "@/components/MeditationPanel";
import { useToast } from "@/components/Toast";
import { deleteMeditation } from "@/lib/actions/meditation";
import { loadDraft, type MeditationDraft } from "@/lib/meditationDraft";
import { formatDate } from "@/lib/format";
import { kstIso } from "@/lib/meditations";
import type { Meditation } from "@/lib/types";

/** 내 묵상 카드 목록 — 카드마다 수정·삭제 */
export default function MeditationNotes({ items, emptyText }: { items: Meditation[]; emptyText: string }) {
  const [editing, setEditing] = useState<MeditationDraft | null>(null);
  const { toast, show } = useToast();
  const close = useCallback(() => setEditing(null), []);

  const startEdit = (m: Meditation) => {
    // 수정하다 닫은 내용이 남아 있으면 이어서
    setEditing(
      loadDraft(m.id) ?? {
        id: m.id,
        date: m.meditation_date,
        passage: m.passage_title,
        content: m.content,
        prayer: m.prayer ?? "",
        isPublic: m.is_public,
      },
    );
  };

  return (
    <>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">{emptyText}</p>
      ) : (
        <ul className="space-y-4">
          {items.map((m) => (
            <NoteCard key={m.id} item={m} onEdit={() => startEdit(m)} onToast={show} />
          ))}
        </ul>
      )}
      <MeditationPanel
        open={editing !== null}
        initial={editing ?? { date: "", passage: "", content: "", prayer: "", isPublic: false }}
        onClose={close}
        onSaved={(msg) => show(msg, true)}
        onError={(msg) => show(msg, false)}
      />
      {toast}
    </>
  );
}

function NoteCard({
  item: m,
  onEdit,
  onToast,
}: {
  item: Meditation;
  onEdit: () => void;
  onToast: (msg: string, ok?: boolean) => void;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const long = m.content.length > 220 || m.content.split("\n").length > 5;

  const onDelete = () =>
    startTransition(async () => {
      const res = await deleteMeditation(m.id);
      onToast(res.message, res.ok);
      setConfirming(false);
      if (res.ok) router.refresh();
    });

  return (
    <li className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <time dateTime={m.meditation_date} className="font-medium text-gray-500">
          {formatDate(kstIso(m.meditation_date))}
        </time>
        {m.passage_title && (
          <span className="rounded-full bg-accent-100 px-2 py-0.5 font-semibold text-accent-700">{m.passage_title}</span>
        )}
        <span
          className={`rounded-full px-2 py-0.5 font-medium ${
            m.is_public ? "bg-leaf-100 text-leaf-700" : "bg-gray-100 text-gray-500"
          }`}
        >
          {m.is_public ? "성도들과 나눔" : "나만 보기"}
        </span>
      </div>

      <p className={`mt-3 whitespace-pre-line leading-7 text-gray-800 ${expanded ? "" : "line-clamp-5"}`}>{m.content}</p>
      {long && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-1 text-sm text-brand-700 hover:underline">
          {expanded ? "접기" : "더 보기"}
        </button>
      )}

      {m.prayer && (
        <div className="mt-4 rounded-xl bg-brand-50 px-4 py-3">
          <p className="text-xs font-semibold text-brand-700">오늘의 기도</p>
          <p className={`mt-1 whitespace-pre-line text-sm leading-6 text-gray-700 ${expanded ? "" : "line-clamp-3"}`}>
            {m.prayer}
          </p>
        </div>
      )}

      <div className="mt-4 flex items-center justify-end gap-2 border-t border-gray-50 pt-3 text-sm">
        {confirming ? (
          <>
            <span className="mr-auto text-red-600">이 묵상을 삭제할까요? 되돌릴 수 없습니다.</span>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-md px-3 py-1.5 text-gray-600 hover:bg-gray-100"
            >
              취소
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={pending}
              className="rounded-md bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {pending ? "삭제 중…" : "삭제"}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onEdit} className="rounded-md px-3 py-1.5 font-medium text-brand-700 hover:bg-brand-50">
              수정
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-md px-3 py-1.5 text-gray-500 hover:bg-gray-100 hover:text-red-600"
            >
              삭제
            </button>
          </>
        )}
      </div>
    </li>
  );
}
