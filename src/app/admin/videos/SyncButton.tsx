"use client";

import { useActionState } from "react";
import { syncNow } from "@/lib/actions/videos";
import { Button, Notice } from "@/components/ui";

export default function SyncButton() {
  const [state, action, pending] = useActionState(syncNow, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <Button type="submit" disabled={pending}>
        {pending ? "가져오는 중…" : "지금 새 영상 가져오기"}
      </Button>
      <Notice state={state} />
    </form>
  );
}
