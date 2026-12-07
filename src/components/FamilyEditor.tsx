"use client";

import { FAMILY_RELATIONS } from "@/data/memberFields";
import { inputClass } from "@/components/ui";
import type { FamilyMember } from "@/lib/types";

const EMPTY: FamilyMember = { name: "", relation: "자녀", birth_date: "", phone: "", attends: true };

/** 가족 사항 입력 (추가·삭제). 값은 hidden input "family"(JSON)로 함께 제출됩니다. */
export default function FamilyEditor({
  value,
  onChange,
  max = 15,
}: {
  value: FamilyMember[];
  onChange: (next: FamilyMember[]) => void;
  max?: number;
}) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const update = (i: number, patch: Partial<FamilyMember>) => onChange(value.map((f, j) => (j === i ? { ...f, ...patch } : f)));

  return (
    <div>
      <input type="hidden" name="family" value={JSON.stringify(value)} />
      {value.length === 0 ? (
        <p className="py-5 text-center text-sm text-gray-400">등록된 가족이 없습니다. &apos;가족 추가&apos; 버튼을 눌러 입력할 수 있습니다.</p>
      ) : (
        <ul className="space-y-3">
          {value.map((f, i) => (
            <li key={i} className="rounded-xl border border-gray-200 p-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_8rem_10rem_1fr]">
                <input
                  value={f.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                  placeholder="성명"
                  maxLength={40}
                  aria-label={`가족 ${i + 1} 성명`}
                  className={inputClass}
                />
                <select
                  value={f.relation}
                  onChange={(e) => update(i, { relation: e.target.value })}
                  aria-label={`가족 ${i + 1} 관계`}
                  className={inputClass}
                >
                  {FAMILY_RELATIONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={f.birth_date}
                  max={today}
                  onChange={(e) => update(i, { birth_date: e.target.value })}
                  aria-label={`가족 ${i + 1} 생년월일`}
                  className={inputClass}
                />
                <input
                  value={f.phone}
                  onChange={(e) => update(i, { phone: e.target.value })}
                  placeholder="휴대전화 (선택)"
                  inputMode="tel"
                  maxLength={20}
                  aria-label={`가족 ${i + 1} 휴대전화`}
                  className={inputClass}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <label className="flex items-center gap-1.5 text-gray-700">
                  <input
                    type="checkbox"
                    checked={f.attends}
                    onChange={(e) => update(i, { attends: e.target.checked })}
                    className="h-4 w-4 accent-brand-600"
                  />
                  본 교회 출석
                </label>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  className="rounded-md px-2 py-1 text-gray-500 hover:bg-gray-100 hover:text-red-600"
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {value.length < max && (
        <button
          type="button"
          onClick={() => onChange([...value, { ...EMPTY }])}
          className="mt-3 w-full rounded-xl border border-dashed border-gray-300 px-3 py-2.5 text-sm font-semibold text-gray-600 hover:border-brand-300 hover:text-brand-700"
        >
          + 가족 추가
        </button>
      )}
    </div>
  );
}
