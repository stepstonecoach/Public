"use client";

import { useRouter } from "next/navigation";

/** 날짜를 골라 그 날의 말씀 묵상으로 이동 */
export default function DatePicker({ date, max }: { date: string; max: string }) {
  const router = useRouter();
  return (
    <input
      type="date"
      value={date}
      max={max}
      aria-label="날짜 선택"
      onChange={(e) => {
        const v = e.target.value;
        if (/^\d{4}-\d{2}-\d{2}$/.test(v) && v <= max) router.push(`/word/${v}`);
      }}
      className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-700"
    />
  );
}
