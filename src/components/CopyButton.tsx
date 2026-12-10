"use client";

import { useState } from "react";

/** 글자를 복사하는 작은 버튼 (예: 계좌복사) */
export default function CopyButton({ text, label = "복사", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      window.prompt("복사해 주세요", text);
      return;
    }
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={className ?? "rounded-md border border-gray-300 bg-white px-2.5 py-1 text-sm font-medium text-gray-700 hover:border-brand-300 hover:text-brand-700"}
    >
      {done ? "복사했습니다 ✓" : label}
    </button>
  );
}
