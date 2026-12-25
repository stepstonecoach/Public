"use client";

import { useActionState, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { updateMyProfile } from "@/lib/actions/auth";
import { Button, Field, Input, Notice, Select, Textarea, inputClass } from "@/components/ui";
import FamilyEditor from "@/components/FamilyEditor";
import { shrinkImage } from "@/app/signup/SignupForm";
import { BAPTISM, BIRTH_CALENDARS, GENDERS, HOUSEHOLD_RELATIONS, MINISTRIES, POSITIONS, REGISTRATION_TYPES, TRAININGS } from "@/data/memberFields";
import { ageOn } from "@/lib/registry";
import { todayKST } from "@/lib/meditations";
import type { FamilyMember, Profile } from "@/lib/types";

/** 내 정보(교적카드) 수정 — 교회가 관리하는 항목(교인번호·소속기관·등록일·승인)은 없음 */
export default function MyInfoForm({ member: m, photoUrl }: { member: Profile; photoUrl: string | null }) {
  const [state, action, pending] = useActionState(updateMyProfile, null);
  const [family, setFamily] = useState<FamilyMember[]>(Array.isArray(m.family) ? m.family : []);
  const [photo, setPhoto] = useState(""); // 새로 고른 사진 (data URL)
  const [photoError, setPhotoError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const today = todayKST();
  const hasMinor = family.some((f) => {
    const age = f.birth_date ? ageOn(f.birth_date, today) : null;
    return age !== null && age < 14;
  });

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    setPhotoError("");
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return setPhotoError("사진 파일만 올릴 수 있습니다.");
    try {
      setPhoto(await shrinkImage(file, 600, 0.85));
    } catch {
      setPhotoError("사진을 읽지 못했습니다. 다른 사진을 선택해 주세요.");
    }
  };
  const shown = photo || photoUrl;

  return (
    <form action={action} className="mt-6 space-y-6 pb-10">
      <input type="hidden" name="photo" value={photo} />

      <Box title="1. 기본 인적사항">
        <div className="mb-5 flex items-center gap-4 rounded-2xl border border-gray-100 bg-gray-50 p-4">
          <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-200 text-gray-400">
            {shown ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shown} alt="교적 사진" className="h-full w-full object-cover" />
            ) : (
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
              </svg>
            )}
          </div>
          <div>
            <p className="font-semibold text-gray-900">교적 사진 (선택)</p>
            <p className="mt-0.5 text-xs text-gray-500">교적 관리에만 사용됩니다.</p>
            <div className="mt-2 flex gap-2">
              <label className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
                {shown ? "사진 바꾸기" : "사진 선택"}
                <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
              </label>
              {photo && (
                <button
                  type="button"
                  onClick={() => {
                    setPhoto("");
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="rounded-lg px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100"
                >
                  바꾸기 취소
                </button>
              )}
            </div>
            {photoError && <p className="mt-1 text-xs text-red-600">{photoError}</p>}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="성명" required>
            <Input name="name" defaultValue={m.name} required maxLength={40} />
          </Field>
          <Field label="성별" required>
            <Select name="gender" options={GENDERS} defaultValue={m.gender ?? ""} required />
          </Field>
          <Field label="생년월일" required>
            <div className="flex gap-2">
              <Input name="birth_date" type="date" defaultValue={m.birth_date ?? ""} className="flex-1" required />
              <select name="birth_calendar" defaultValue={m.birth_calendar ?? "양력"} className={`${inputClass} w-24`} aria-label="양력/음력">
                {BIRTH_CALENDARS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </Field>
          <Field label="휴대전화" required>
            <Input name="phone" type="tel" inputMode="tel" defaultValue={m.phone ?? ""} required placeholder="010-0000-0000" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="거주지 주소" required>
              <Input name="address" defaultValue={m.address ?? ""} required />
            </Field>
          </div>
          <Field label="세대주 성명">
            <Input name="household_head" defaultValue={m.household_head ?? ""} />
          </Field>
          <Field label="세대주와의 관계">
            <Select name="household_relation" options={HOUSEHOLD_RELATIONS} defaultValue={m.household_relation ?? ""} />
          </Field>
          <Field label="직업 / 직장">
            <Input name="occupation" defaultValue={m.occupation ?? ""} />
          </Field>
          <Field label="차량번호">
            <Input name="car_number" defaultValue={m.car_number ?? ""} />
          </Field>
        </div>
      </Box>

      <Box title="2. 신앙 이력">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="세례 / 신급 구분" required>
            <Select name="baptism" options={withCurrent(BAPTISM, m.baptism)} defaultValue={m.baptism ?? ""} required />
          </Field>
          <Field label="세례(입교) 일자">
            <Input name="baptism_date" type="date" defaultValue={m.baptism_date ?? ""} />
          </Field>
          <Field label="세례(입교) 집례 교회">
            <Input name="baptism_church" defaultValue={m.baptism_church ?? ""} />
          </Field>
          <Field label="등록 구분">
            <Select name="registration_type" options={REGISTRATION_TYPES} defaultValue={m.registration_type ?? ""} />
          </Field>
          <Field label="이전 출석교회 / 인도자">
            <Input name="previous_church" defaultValue={m.previous_church ?? ""} />
          </Field>
        </div>
      </Box>

      <Box title="3. 직분 · 양육 · 사역">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="현재 직분" required>
            <Select name="position" options={withCurrent(POSITIONS, m.position)} defaultValue={m.position ?? ""} required />
          </Field>
        </div>
        <Checks title="양육 이수 현황" name="training" items={TRAININGS} checked={m.training ?? []} />
        <Checks title="현재 또는 희망 봉사부서" name="ministries" items={MINISTRIES} checked={m.ministries ?? []} />
        <div className="mt-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-gray-700">기도제목 및 심방 요청사항 (교역자만 봅니다)</span>
            <label className="flex items-center gap-1.5 text-sm text-gray-700">
              <input type="checkbox" name="visit_requested" defaultChecked={m.visit_requested} className="h-4 w-4 accent-brand-600" />
              목회자 심방 희망
            </label>
          </div>
          <Textarea name="prayer_request" rows={3} defaultValue={m.prayer_request ?? ""} />
        </div>
      </Box>

      <Box title="4. 가족 사항">
        <FamilyEditor value={family} onChange={setFamily} />
        {hasMinor && !m.consent_minor && (
          <label className="mt-4 flex items-start gap-2 rounded-xl bg-accent-100/60 p-3 text-sm text-gray-800">
            <input type="checkbox" name="consent_minor" className="mt-0.5 h-4 w-4 accent-brand-600" />
            [필수] 만 14세 미만 가족의 개인정보 수집·이용에 법정대리인으로서 동의합니다.
          </label>
        )}
      </Box>

      <Box title="5. 동의">
        <p className="text-sm text-gray-700">
          [필수] 개인정보 수집·이용: <b>동의 ({m.privacy_agreed_at?.slice(0, 10)})</b>
        </p>
        <label className="mt-3 flex items-center gap-2 text-sm text-gray-800">
          <input type="checkbox" name="consent_directory" defaultChecked={m.consent_directory} className="h-4 w-4 accent-brand-600" />
          [선택] 교회 요람·연락망에 연락처를 싣는 것에 동의합니다.
        </label>
      </Box>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white/95 p-3 shadow-lg backdrop-blur">
        <Button type="submit" disabled={pending} className="px-6 py-3">
          {pending ? "저장 중…" : "내 정보 저장"}
        </Button>
        <Notice state={state} />
      </div>
    </form>
  );
}

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5">
      <h2 className="mb-4 font-bold text-gray-900">{title}</h2>
      {children}
    </section>
  );
}

function Checks({ title, name, items, checked }: { title: string; name: string; items: readonly string[]; checked: string[] }) {
  const all = [...items, ...checked.filter((c) => !items.includes(c))];
  return (
    <fieldset className="mt-5">
      <legend className="mb-2 text-sm font-medium text-gray-700">{title}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {all.map((it) => (
          <label key={it} className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
            <input type="checkbox" name={name} value={it} defaultChecked={checked.includes(it)} className="h-4 w-4 accent-brand-600" />
            {it}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function withCurrent(list: readonly string[], current: string | null): string[] {
  return current && !list.includes(current) ? [...list, current] : [...list];
}
