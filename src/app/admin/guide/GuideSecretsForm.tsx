"use client";

import { useActionState } from "react";
import { saveGuideSecrets } from "@/lib/actions/admin";
import { Button, Notice, inputClass } from "@/components/ui";

export default function GuideSecretsForm({ fields, values }: { fields: { key: string; label: string }[]; values: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveGuideSecrets, null);
  return (
    <form action={action} className="mt-6 space-y-3">
      {fields.map((f) => (
        <label key={f.key} className="grid items-center gap-1 sm:grid-cols-[14rem_1fr] sm:gap-3">
          <span className="text-sm font-medium text-gray-700">{f.label}</span>
          <input name={f.key} defaultValue={values[f.key] ?? ""} maxLength={200} autoComplete="off" className={inputClass} />
        </label>
      ))}
      <div className="flex flex-wrap items-center gap-3 pt-3">
        <Button type="submit" disabled={pending} className="px-6 py-3">
          {pending ? "저장 중…" : "저장"}
        </Button>
        <Notice state={state} />
      </div>
    </form>
  );
}
