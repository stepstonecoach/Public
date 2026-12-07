"use client";

import { cellLeaderNames } from "@/data/church";
import { useActionState, useState, type ReactNode } from "react";
import { updateMember } from "@/lib/actions/admin";
import { Button, Field, Input, Notice, Select, Textarea, inputClass } from "@/components/ui";
import FamilyEditor from "@/components/FamilyEditor";
import {
  BAPTISM,
  BIRTH_CALENDARS,
  DISTRICTS,
  GENDERS,
  HOUSEHOLD_RELATIONS,
  MINISTRIES,
  POSITIONS,
  REGISTRATION_TYPES,
  STAGE_LABEL,
  TRAININGS,
} from "@/data/memberFields";
import type { FamilyMember, Profile } from "@/lib/types";

export default function MemberEditForm({ member: m, cells }: { member: Profile; cells: string[] }) {
  const [state, action, pending] = useActionState(updateMember, null);
  const [family, setFamily] = useState<FamilyMember[]>(Array.isArray(m.family) ? m.family : []);

  return (
    <form action={action} className="mt-8 space-y-6">
      <input type="hidden" name="id" value={m.id} />

      {/* 관리 항목 */}
      <Box title="교회 관리" tone="accent">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="등록 단계" hint="온라인 등록 = 임시 등록 → 새가족반 교육 → 수료하면 정식 등록">
            <select name="registration_stage" defaultValue={m.registration_stage} className={inputClass}>
              {Object.entries(STAGE_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="소속기관 (셀처치·부서)" hint="목록은 '소속기관 관리'에서 추가합니다">
            <Select name="cell" options={withCurrent(cells, m.cell)} placeholder="미배정" defaultValue={m.cell ?? ""} />
          </Field>
          <Field label="셀리더" hint="셀리더로 지정하면 로그인했을 때 '셀보고서' 메뉴가 보입니다">
            <label className="flex h-[42px] items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800">
              <input type="checkbox" name="is_cell_leader" defaultChecked={m.is_cell_leader} className="h-4 w-4 accent-brand-600" />
              셀리더로 지정
              {!m.is_cell_leader && cellLeaderNames.includes(m.name.trim()) && (
                <span className="ml-auto rounded bg-accent-100 px-1.5 py-0.5 text-xs font-semibold text-accent-700">명단에 있는 분</span>
              )}
            </label>
          </Field>
          <Field label="사이트 이용 승인">
            <select name="status" defaultValue={m.status} className={inputClass}>
              <option value="pending">승인 대기</option>
              <option value="approved">승인</option>
              <option value="rejected">반려</option>
            </select>
          </Field>
          <Field label="권한" hint="관리자는 성도 관리와 본문·해설 작성이 가능합니다">
            <select name="role" defaultValue={m.role} className={inputClass}>
              <option value="member">성도</option>
              <option value="admin">관리자</option>
            </select>
          </Field>
          <Field label="교구/구역">
            <Select name="district" options={withCurrent(DISTRICTS, m.district)} defaultValue={m.district ?? ""} />
          </Field>
          <Field label="교인번호">
            <Input name="member_no" defaultValue={m.member_no ?? ""} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="관리자 메모" hint="성도 본인에게는 보이지 않습니다">
              <Textarea name="memo" rows={2} defaultValue={m.memo ?? ""} />
            </Field>
          </div>
        </div>
      </Box>

      <Box title="1. 기본 인적사항">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="성명" required>
            <Input name="name" defaultValue={m.name} required />
          </Field>
          <Field label="성별">
            <Select name="gender" options={GENDERS} defaultValue={m.gender ?? ""} />
          </Field>
          <Field label="생년월일">
            <div className="flex gap-2">
              <Input name="birth_date" type="date" defaultValue={m.birth_date ?? ""} className="flex-1" />
              <select name="birth_calendar" defaultValue={m.birth_calendar ?? "양력"} className={`${inputClass} w-24`} aria-label="양력/음력">
                {BIRTH_CALENDARS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </Field>
          <Field label="휴대전화">
            <Input name="phone" defaultValue={m.phone ?? ""} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="거주지 주소">
              <Input name="address" defaultValue={m.address ?? ""} />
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
          <Field label="세례 / 신급 구분">
            <Select name="baptism" options={withCurrent(BAPTISM, m.baptism)} defaultValue={m.baptism ?? ""} />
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
          <Field label="본 교회 등록일">
            <Input name="registered_at" type="date" defaultValue={m.registered_at ?? ""} />
          </Field>
          <Field label="이전 출석교회 / 인도자">
            <Input name="previous_church" defaultValue={m.previous_church ?? ""} />
          </Field>
        </div>
      </Box>

      <Box title="3. 직분 · 양육 · 사역">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="현재 직분">
            <Select name="position" options={withCurrent(POSITIONS, m.position)} defaultValue={m.position ?? ""} />
          </Field>
        </div>
        <Checks title="양육 이수 현황" name="training" items={TRAININGS} checked={m.training ?? []} />
        <Checks title="현재 또는 희망 봉사부서" name="ministries" items={MINISTRIES} checked={m.ministries ?? []} />
        <div className="mt-5">
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700">기도제목 및 심방 요청사항 (교역자 열람용)</span>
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
        <div className="mt-4">
          <Field label="가족 메모 (관리자)">
            <Textarea name="family_note" rows={2} defaultValue={m.family_note ?? ""} />
          </Field>
        </div>
      </Box>

      <Box title="5. 동의 현황">
        <ul className="space-y-1 text-sm text-gray-700">
          <li>
            [필수] 개인정보 수집·이용:{" "}
            <b>{m.privacy_agreed_at ? `동의 (${m.privacy_agreed_at.slice(0, 10)})` : "기록 없음"}</b>
          </li>
          <li>
            [해당 시] 14세 미만 자녀 법정대리인 동의: <b>{m.consent_minor ? "동의" : "미동의"}</b>
          </li>
        </ul>
        <label className="mt-3 flex items-center gap-2 text-sm text-gray-800">
          <input type="checkbox" name="consent_directory" defaultChecked={m.consent_directory} className="h-4 w-4 accent-brand-600" />
          [선택] 교회 요람·연락망 공유 동의 (본인 요청이 있을 때만 바꾸세요)
        </label>
      </Box>

      <Notice state={state} />
      <Button type="submit" disabled={pending} className="w-full py-3 sm:w-auto">
        {pending ? "저장 중…" : "저장"}
      </Button>
    </form>
  );
}

function Box({ title, tone, children }: { title: string; tone?: "accent"; children: ReactNode }) {
  return (
    <section
      className={`rounded-2xl border p-5 ${tone === "accent" ? "border-accent-300 bg-accent-100/40" : "border-gray-200 bg-white"}`}
    >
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

/** 목록에 없는 기존 값도 선택지에 유지 */
function withCurrent(list: readonly string[], current: string | null): string[] {
  return current && !list.includes(current) ? [...list, current] : [...list];
}
