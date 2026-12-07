"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addComment, deleteComment } from "@/lib/actions/comments";
import type { MeditationComment } from "@/lib/types";

const timeLabel = (iso: string) =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }).format(
    new Date(iso),
  );

/** 묵상 나눔 카드 아래 댓글 */
export default function MeditationComments({ meditationId, comments }: { meditationId: string; comments: MeditationComment[] }) {
  const [open, setOpen] = useState(comments.length > 0 && comments.length <= 3);
  const [state, action, pending] = useActionState(addComment, null);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      setOpen(true);
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="mt-4 border-t border-gray-100 pt-3">
      <button type="button" onClick={() => setOpen((v) => !v)} className="text-sm font-medium text-gray-600 hover:text-brand-700" aria-expanded={open}>
        💬 댓글 {comments.length}
        <span className="ml-1 text-xs text-gray-400">{open ? "접기" : "보기·쓰기"}</span>
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          {comments.length > 0 && (
            <ul className="space-y-2">
              {comments.map((c) => (
                <CommentItem key={c.id} comment={c} />
              ))}
            </ul>
          )}
          <form ref={formRef} action={action} className="flex items-end gap-2">
            <input type="hidden" name="meditation_id" value={meditationId} />
            <textarea
              name="body"
              required
              maxLength={1000}
              rows={1}
              placeholder="따뜻한 격려와 아멘을 남겨 주세요"
              aria-label="댓글"
              className="min-h-10 w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            <button disabled={pending} className="shrink-0 rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
              {pending ? "…" : "등록"}
            </button>
          </form>
          {state && !state.ok && <p className="text-xs text-red-600">{state.message}</p>}
        </div>
      )}
    </div>
  );
}

function CommentItem({ comment: c }: { comment: MeditationComment }) {
  const [state, action, pending] = useActionState(deleteComment, null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);
  if (state?.ok) return null;

  return (
    <li className="rounded-lg bg-gray-50 px-3 py-2 text-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-gray-800">
          {c.author_name}
          <span className="ml-2 text-xs font-normal text-gray-400">{timeLabel(c.created_at)}</span>
        </span>
        {c.can_delete && (
          <form
            action={action}
            onSubmit={(e) => {
              if (!confirm("이 댓글을 지울까요?")) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={c.id} />
            <button disabled={pending} className="text-xs text-gray-400 hover:text-red-600">
              삭제
            </button>
          </form>
        )}
      </div>
      <p className="mt-0.5 whitespace-pre-line text-gray-700">{c.body}</p>
      {state && !state.ok && <p className="text-xs text-red-600">{state.message}</p>}
    </li>
  );
}
