"use client";

import { useActionState, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { completeRegistry, signup } from "@/lib/actions/auth";
import { Field, Input, Notice, Select, Textarea, inputClass } from "@/components/ui";
import FamilyEditor from "@/components/FamilyEditor";
import {
  BAPTISM,
  BIRTH_CALENDARS,
  HOUSEHOLD_RELATIONS,
  MINISTRIES,
  POSITIONS,
  PRIVACY_ITEMS,
  REGISTRATION_TYPES,
  TRAININGS,
} from "@/data/memberFields";
import { todayKST } from "@/lib/meditations";
import { ageOn } from "@/lib/registry";
import type { FamilyMember } from "@/lib/types";

/** 온라인 교적카드 — 1 기본 인적사항 / 2 신앙 이력 / 3 직분·소속·양육·사역 / 4 가족 / 5 개인정보 동의 */
export default function SignupForm({
  cells,
  complete,
}: {
  cells: string[];
  /** 소셜 로그인으로 계정이 이미 있는 경우: 로그인 계정 칸 없이 교적카드만 */
  complete?: { name: string; email: string; providerLabel: string };
}) {
  const [state, action, pending] = useActionState(complete ? completeRegistry : signup, null);
  const [photo, setPhoto] = useState(""); // 줄인 사진 (data URL)
  const [photoError, setPhotoError] = useState("");
  const [family, setFamily] = useState<FamilyMember[]>([]);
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

  return (
    <form
      action={action}
      onReset={() => {
        setPhoto("");
        setFamily([]);
        if (fileRef.current) fileRef.current.value = "";
      }}
      className="mt-8 space-y-6"
    >
      {/* 0. 로그인 계정 */}
      {complete ? (
        <Section no="0" title="로그인 계정" desc={`${complete.providerLabel} 계정으로 연결되었습니다. 다음부터는 '${complete.providerLabel}로 계속하기'로 로그인하세요.`}>
          <p className="rounded-xl bg-leaf-100 px-4 py-3 text-sm text-leaf-700">
            ✓ {complete.providerLabel} 로그인 연결 완료{complete.email && <span className="ml-1 text-gray-600">({complete.email})</span>}
          </p>
        </Section>
      ) : (
      <Section no="0" title="로그인 계정" desc="홈페이지 로그인에 사용할 이메일과 비밀번호입니다.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="이메일" required>
            <Input name="email" type="email" autoComplete="email" placeholder="example@email.com" required />
          </Field>
          <div className="hidden sm:block" />
          <Field label="비밀번호" required hint="8자 이상">
            <Input name="password" type="password" autoComplete="new-password" minLength={8} required />
          </Field>
          <Field label="비밀번호 확인" required>
            <Input name="passwordConfirm" type="password" autoComplete="new-password" minLength={8} required />
          </Field>
        </div>
      </Section>
      )}

      {/* 1. 기본 인적사항 */}
      <Section no="1" title="기본 인적사항">
        <div className="mb-5 flex items-center gap-4 rounded-2xl border border-gray-100 bg-gray-50 p-4">
          <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-200 text-gray-400">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="선택한 교적 사진" className="h-full w-full object-cover" />
            ) : (
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
              </svg>
            )}
          </div>
          <div>
            <p className="font-semibold text-gray-900">교적 사진 (선택)</p>
            <p className="mt-0.5 text-xs text-gray-500">정면 사진을 선택하시면 교적 관리에만 사용됩니다.</p>
            <div className="mt-2 flex gap-2">
              <label className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">
                사진 선택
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
                  삭제
                </button>
              )}
            </div>
            {photoError && <p className="mt-1 text-xs text-red-600">{photoError}</p>}
          </div>
          <input type="hidden" name="photo" value={photo} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="성명 (한글)" required>
            <Input name="name" autoComplete="name" placeholder="예: 홍길동" defaultValue={complete?.name ?? ""} required />
          </Field>
          <Field label="교인번호 (선택)">
            <Input name="member_no" placeholder="예: GC-2026-001" />
          </Field>

          <fieldset>
            <legend className="mb-1 block text-sm font-medium text-gray-700">
              성별<span className="ml-0.5 text-red-500">*</span>
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {(["남", "여"] as const).map((g, i) => (
                <label
                  key={g}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:font-semibold has-[:checked]:text-brand-800"
                >
                  <input type="radio" name="gender" value={g} defaultChecked={i === 0} className="accent-brand-600" required />
                  {g === "남" ? "남성" : "여성"}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="생년월일 (주민번호 미수집)" required>
            <div className="flex gap-2">
              <Input name="birth_date" type="date" max={today} required className="flex-1" />
              <select name="birth_calendar" defaultValue="양력" className={`${inputClass} w-24`} aria-label="양력/음력">
                {BIRTH_CALENDARS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </Field>

          <Field label="휴대전화" required>
            <Input name="phone" type="tel" inputMode="tel" placeholder="010-0000-0000" autoComplete="tel" required />
          </Field>
          <div className="hidden sm:block" />

          <div className="sm:col-span-2">
            <Field label="거주지 주소" required>
              <Input name="address" autoComplete="street-address" placeholder="도로명 주소 및 동·호수 (예: 인천광역시 미추홀구 주승로96번길 7, 2층)" required />
            </Field>
          </div>

          <Field label="세대주 성명">
            <Input name="household_head" placeholder="본인일 경우 본인 성명 입력" />
          </Field>
          <Field label="세대주와의 관계">
            <Select name="household_relation" options={HOUSEHOLD_RELATIONS} defaultValue="본인(세대주)" />
          </Field>

          <Field label="직업 / 직장 (학생은 학교·학년)">
            <Input name="occupation" placeholder="예: 초등학교 교사 / 주부 / OO대 2학년" />
          </Field>
          <Field label="차량번호 (주차 등록용, 선택)">
            <Input name="car_number" placeholder="예: 123가 4567" />
          </Field>
        </div>
      </Section>

      {/* 2. 신앙 이력 */}
      <Section no="2" title="신앙 이력">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="세례 / 신급 구분" required>
            <Select name="baptism" options={BAPTISM} defaultValue={BAPTISM[0]} required />
          </Field>
          <Field label="세례(입교) 일자 (선택)">
            <Input name="baptism_date" type="date" max={today} />
          </Field>
          <Field label="세례(입교) 집례 교회 (선택)">
            <Input name="baptism_church" placeholder="예: 서울 OO교회" />
          </Field>
          <Field label="등록 구분">
            <Select name="registration_type" options={REGISTRATION_TYPES} defaultValue={REGISTRATION_TYPES[0]} />
          </Field>
          <Field label="본 교회 등록일">
            <Input name="registered_at" type="date" defaultValue={today} max={today} />
          </Field>
          <Field label="이전 출석교회 / 인도자 (선택)">
            <Input name="previous_church" placeholder="예: OO교회 / 김집사 인도" />
          </Field>
        </div>
      </Section>

      {/* 3. 직분·소속·양육·사역 */}
      <Section no="3" title="직분 · 소속 · 양육 · 사역">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="현재 직분" required>
            <Select name="position" options={POSITIONS} defaultValue="성도" required />
          </Field>
          <Field label="소속기관 (셀처치 · 부서)">
            <Select name="cell" options={cells} placeholder="아직 정하지 않음" defaultValue={cells[0] ?? ""} />
          </Field>
        </div>

        <CheckGroup title="양육 이수 현황 (이수한 과정 모두 체크)" name="training" items={TRAININGS} />
        <CheckGroup title="현재 또는 희망 봉사부서 (복수 선택 가능)" name="ministries" items={MINISTRIES} />

        <div className="mt-6">
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700">기도제목 및 심방 요청사항 (비공개 · 교역자 열람용)</span>
            <label className="flex shrink-0 items-center gap-1.5 text-sm text-gray-700">
              <input type="checkbox" name="visit_requested" className="h-4 w-4 accent-brand-600" />
              목회자 심방 희망
            </label>
          </div>
          <Textarea
            name="prayer_request"
            rows={3}
            maxLength={3000}
            placeholder="담임목사님과 교역자분들께 나누고 싶은 기도제목이나 심방 희망 일시를 적어 주세요."
          />
        </div>
      </Section>

      {/* 4. 가족 사항 */}
      <Section
        no="4"
        title="가족 사항 (선택)"
        desc="함께 거주하거나 기도해야 할 가족 구성원을 추가해 주세요."
      >
        <FamilyEditor value={family} onChange={setFamily} />
      </Section>

      {/* 5. 개인정보 동의 */}
      <Section no="5" title="개인정보 수집·이용 및 보호 동의 (개인정보보호법 준수)" desc="주민등록번호 등 고유식별정보는 수집하지 않습니다." accent>
        <ol className="space-y-2 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm leading-6 text-gray-600">
          {PRIVACY_ITEMS.map((it, i) => (
            <li key={it.title}>
              <b className="text-gray-800">
                {i + 1}. {it.title}:
              </b>{" "}
              {it.body}
            </li>
          ))}
        </ol>
        <div className="mt-4 space-y-3 text-sm sm:text-base">
          <label className="flex items-start gap-2 font-semibold text-gray-900">
            <input type="checkbox" name="privacy" required className="mt-1 h-4 w-4 shrink-0 accent-brand-600" />
            <span>
              [필수] 개인정보보호법에 따른 교적 정보 수집 및 이용에 동의합니다.<span className="text-red-500"> *</span>
            </span>
          </label>
          <label className="flex items-start gap-2 text-gray-800">
            <input type="checkbox" name="consent_minor" required={hasMinor} className="mt-1 h-4 w-4 shrink-0 accent-brand-600" />
            <span>
              [해당 시] 만 14세 미만 자녀 정보를 기재한 경우, 법정대리인(부모)으로서 수집에 동의합니다.
              {hasMinor && <span className="ml-1 text-xs font-semibold text-red-600">(만 14세 미만 가족이 있어 필수)</span>}
            </span>
          </label>
          <label className="flex items-start gap-2 text-gray-800">
            <input type="checkbox" name="consent_directory" className="mt-1 h-4 w-4 shrink-0 accent-brand-600" />
            <span>[선택] 교회 요람 및 구역(목장) 연락망 공유에 동의합니다. (미체크 시 비공개 처리)</span>
          </label>
        </div>
      </Section>

      <Notice state={state} />
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-900 px-5 py-4 text-base font-bold text-white shadow-sm hover:bg-brand-800 disabled:opacity-60"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          {pending ? "제출하는 중…" : "교적부 안전하게 제출하기"}
        </button>
        <button type="reset" className="rounded-2xl border border-gray-300 bg-white px-6 py-4 font-semibold text-gray-700 hover:bg-gray-50">
          초기화
        </button>
      </div>
    </form>
  );
}

function Section({
  no,
  title,
  desc,
  action,
  accent,
  children,
}: {
  no: string;
  title: string;
  desc?: string;
  action?: ReactNode;
  accent?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
              accent ? "bg-leaf-100 text-leaf-700" : "bg-gray-100 text-gray-700"
            }`}
          >
            {no}
          </span>
          <div>
            <h2 className="text-lg font-bold text-gray-900">{title}</h2>
            {desc && <p className="mt-0.5 text-sm text-gray-500">{desc}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function CheckGroup({ title, name, items }: { title: string; name: string; items: readonly string[] }) {
  return (
    <fieldset className="mt-6">
      <legend className="mb-2 text-sm font-medium text-gray-700">{title}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((it) => (
          <label
            key={it}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-800 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50"
          >
            <input type="checkbox" name={name} value={it} className="h-4 w-4 accent-brand-600" />
            {it}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** 사진을 긴 변 maxSize(px) 이하 JPEG로 줄여 data URL로 돌려줌 (보통 100KB 안팎) */
function shrinkImage(file: File, maxSize: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("load"));
    };
    img.src = url;
  });
}
