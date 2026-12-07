"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addCell, deleteCell, updateCell } from "@/lib/actions/admin";
import { Button, Notice, inputClass } from "@/components/ui";
import type { Cell } from "@/lib/cells";
import type { Mission } from "@/lib/types";

export function AddCellForm() {
  const [state, action, pending] = useActionState(addCell, null);
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      router.refresh(); // 추가한 항목을 아래 목록에 바로 표시
    }
  }, [state, router]);

  return (
    <form ref={ref} action={action} className="mt-6 rounded-2xl border border-brand-100 bg-brand-50 p-4">
      <label className="mb-1 block text-sm font-semibold text-gray-800" htmlFor="new-cell">
        새 소속기관 추가
      </label>
      <div className="flex gap-2">
        <input id="new-cell" name="name" required maxLength={40} placeholder="예: 갈릴리 셀, 청년부, 찬양대" className={inputClass} />
        <Button type="submit" disabled={pending} className="shrink-0">
          {pending ? "추가 중…" : "추가"}
        </Button>
      </div>
      <div className="mt-2">
        <Notice state={state} />
      </div>
    </form>
  );
}

export function CellRow({ cell: c, members, missions }: { cell: Cell; members: number; missions: Mission[] }) {
  const [state, action, pending] = useActionState(updateCell, null);
  const [delState, delAction, deleting] = useActionState(deleteCell, null);
  const [confirming, setConfirming] = useState(false);
  const router = useRouter();
  useEffect(() => {
    if (state?.ok || delState?.ok) router.refresh();
  }, [state, delState, router]);

  // 삭제되면 서버 새로고침을 기다리지 않고 바로 목록에서 뺌
  if (delState?.ok) return null;

  return (
    <li className="px-4 py-3">
      <form action={action} className="grid grid-cols-[4.5rem_1fr] items-center gap-2 sm:grid-cols-[5rem_1fr_8rem_6rem_5rem_auto] sm:gap-3">
        <input type="hidden" name="id" value={c.id} />
        <input
          name="sort_order"
          type="number"
          min={0}
          max={9999}
          defaultValue={c.sort_order}
          aria-label={`${c.name} 순서`}
          className={`${inputClass} px-2 py-1.5`}
        />
        <input name="name" defaultValue={c.name} required maxLength={40} aria-label="이름" className={`${inputClass} py-1.5`} />
        <select
          name="mission_id"
          defaultValue={c.mission_id ?? ""}
          aria-label={`${c.name} 협력선교지`}
          className={`${inputClass} col-span-2 py-1.5 sm:col-span-1`}
        >
          <option value="">선교지 없음</option>
          {missions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-gray-700">
          <input type="checkbox" name="is_active" defaultChecked={c.is_active} className="h-4 w-4 accent-brand-600" />
          {c.is_active ? "표시" : "숨김"}
        </label>
        <span className="text-right text-sm text-gray-600">{members}명</span>
        <div className="col-span-2 flex justify-end gap-1 sm:col-span-1">
          <Button type="submit" variant="secondary" disabled={pending} className="px-3 py-1.5">
            {pending ? "저장 중…" : "저장"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setConfirming(true)} className="px-3 py-1.5 text-red-600 hover:bg-red-50">
            삭제
          </Button>
        </div>
      </form>

      {confirming && (
        <form action={delAction} className="mt-2 flex flex-wrap items-center justify-end gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm">
          <input type="hidden" name="id" value={c.id} />
          <span className="mr-auto text-red-700">&apos;{c.name}&apos;을(를) 삭제할까요?</span>
          <button type="button" onClick={() => setConfirming(false)} className="rounded-md px-3 py-1 text-gray-600 hover:bg-white">
            취소
          </button>
          <button disabled={deleting} className="rounded-md bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-700 disabled:opacity-60">
            {deleting ? "삭제 중…" : "삭제"}
          </button>
        </form>
      )}
      {(state || delState) && (
        <div className="mt-2">
          <Notice state={delState ?? state} />
        </div>
      )}
    </li>
  );
}
