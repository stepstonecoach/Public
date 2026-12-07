import Link from "next/link";
import Container from "@/components/Container";
import { inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getAllCells } from "@/lib/cells";
import { cellLeaderNames } from "@/data/church";
import { setMemberStage, setMemberStatus } from "@/lib/actions/admin";
import { ageOf, applyMemberFilters, filtersToQuery, parseMemberFilters } from "@/lib/members";
import { BAPTISM, DISTRICTS, GENDERS, MINISTRIES, POSITIONS, ROLE_LABEL, STAGE_LABEL, STATUS_LABEL, TRAININGS } from "@/data/memberFields";
import type { Profile, RegistrationStage } from "@/lib/types";

const PAGE_SIZE = 50;

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const filters = parseMemberFilters(sp);
  const page = Math.max(1, Number(Array.isArray(sp.page) ? sp.page[0] : sp.page) || 1);
  const { supabase } = await requireAdmin();

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await applyMemberFilters(
    supabase.from("profiles").select("*", { count: "exact" }),
    filters,
  ).range(from, from + PAGE_SIZE - 1);
  const members = (data ?? []) as Profile[];
  const total = (count as number | null) ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const { count: pendingCount } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");

  // 등록 단계별 인원, 셀 목록
  const stageKeys = Object.keys(STAGE_LABEL) as RegistrationStage[];
  const stageCounts = await Promise.all(
    stageKeys.map(async (st) => {
      const { count: c } = await supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("registration_stage", st);
      return [st, c ?? 0] as const;
    }),
  );
  const { data: cellRows } = await supabase.from("profiles").select("cell").not("cell", "is", null);
  const listed = (await getAllCells()).map((c) => c.name);
  const cells = [...new Set([...listed, ...((cellRows ?? []) as { cell: string }[]).map((r) => r.cell)])];

  const qs = filtersToQuery(filters);

  return (
    <Container className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">성도 관리</h1>
          <p className="mt-1 text-sm text-gray-500">
            검색 결과 {total.toLocaleString()}명
            {!!pendingCount && (
              <Link href="/admin/members?status=pending" className="ml-3 font-semibold text-accent-700 hover:underline">
                승인 대기 {pendingCount}명 →
              </Link>
            )}
          </p>
        </div>
        <a
          href={`/admin/members/export${qs ? `?${qs}` : ""}`}
          className="rounded-lg bg-leaf-700 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          검색 결과 엑셀 다운로드
        </a>
      </div>

      {/* 등록 단계별 인원 */}
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {stageCounts.map(([st, c]) => (
          <Link
            key={st}
            href={`/admin/members?stage=${st}`}
            className={`rounded-full border px-3 py-1 ${
              filters.stage === st ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {STAGE_LABEL[st]} <b>{c}</b>
          </Link>
        ))}
      </div>

      {/* 검색 조건 (GET 폼 — 주소창에 조건이 남아 공유·새로고침 가능) */}
      <form method="get" className="mt-6 grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input
          name="q"
          defaultValue={filters.q}
          placeholder="이름·교인번호·휴대폰·이메일·주소·직업·차량·메모"
          className={`${inputClass} sm:col-span-2 lg:col-span-2`}
        />
        <Sel name="stage" value={filters.stage} label="등록 단계" options={Object.entries(STAGE_LABEL)} />
        <Sel
          name="cell"
          value={filters.cell}
          label="소속 셀"
          options={[["none", "셀 미배정"], ...cells.map((c) => [c, c])]}
        />
        <Sel name="status" value={filters.status} label="사이트 승인" options={Object.entries(STATUS_LABEL)} />
        <Sel name="ministry" value={filters.ministry} label="봉사부서" options={MINISTRIES.map((d) => [d, d])} />
        <Sel name="training" value={filters.training} label="양육 과정" options={TRAININGS.map((d) => [d, d])} />
        <Sel name="visit" value={filters.visit} label="심방 희망 (전체)" options={[["1", "심방 희망자만"]]} />
        <Sel name="district" value={filters.district} label="교구/구역" options={DISTRICTS.map((d) => [d, d])} />
        <Sel name="position" value={filters.position} label="직분" options={POSITIONS.map((d) => [d, d])} />
        <Sel name="baptism" value={filters.baptism} label="신급" options={BAPTISM.map((d) => [d, d])} />
        <Sel name="gender" value={filters.gender} label="성별" options={GENDERS.map((d) => [d, d])} />
        <Sel
          name="birthMonth"
          value={filters.birthMonth}
          label="생일 월"
          options={Array.from({ length: 12 }, (_, i) => [String(i + 1), `${i + 1}월 생일`])}
        />
        <div className="flex items-center gap-1">
          <input name="ageMin" type="number" min={0} defaultValue={filters.ageMin} placeholder="나이 ~부터" className={inputClass} />
          <span className="text-gray-400">~</span>
          <input name="ageMax" type="number" min={0} defaultValue={filters.ageMax} placeholder="까지" className={inputClass} />
        </div>
        <div className="flex items-center gap-1 sm:col-span-2">
          <span className="shrink-0 text-xs text-gray-500">등록일</span>
          <input name="regFrom" type="date" defaultValue={filters.regFrom} className={inputClass} />
          <span className="text-gray-400">~</span>
          <input name="regTo" type="date" defaultValue={filters.regTo} className={inputClass} />
        </div>
        <Sel name="role" value={filters.role} label="권한" options={Object.entries(ROLE_LABEL)} />
        <Sel
          name="sort"
          value={filters.sort}
          label="정렬: 이름순"
          options={[
            ["created_desc", "정렬: 최근 가입순"],
            ["registered_desc", "정렬: 최근 등록순"],
            ["birth", "정렬: 생일순"],
          ]}
        />
        <div className="flex gap-2 lg:col-span-1">
          <button className="flex-1 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            검색
          </button>
          <Link href="/admin/members" className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
            초기화
          </Link>
        </div>
      </form>

      {error && <p className="mt-4 text-sm text-red-600">조회 오류: {error.message}</p>}

      {/* 목록 */}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-gray-200">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              {["이름", "휴대폰", "생년월일(나이)", "성별", "소속 셀", "직분", "등록 단계", "등록일", "사이트 승인", ""].map((h) => (
                <th key={h} className="px-3 py-3 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-brand-50/40">
                <td className="px-3 py-2.5 font-medium text-gray-900">
                  <Link href={`/admin/members/${m.id}`} className="hover:text-brand-700 hover:underline">
                    {m.name || "(이름 없음)"}
                  </Link>
                  {m.role === "admin" && (
                    <span className="ml-1.5 rounded bg-brand-100 px-1.5 py-0.5 text-[11px] text-brand-700">관리자</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-gray-700">{m.phone}</td>
                <td className="px-3 py-2.5 text-gray-700">
                  {m.birth_date ? `${m.birth_date} (${ageOf(m.birth_date)})` : ""}
                </td>
                <td className="px-3 py-2.5 text-gray-700">{m.gender}</td>
                <td className="px-3 py-2.5 text-gray-700">
                  {m.cell ?? <span className="text-gray-300">미배정</span>}
                  {m.is_cell_leader && <span className="ml-1.5 rounded bg-leaf-100 px-1.5 py-0.5 text-xs font-semibold text-leaf-700">리더</span>}
                  {!m.is_cell_leader && cellLeaderNames.includes(m.name.trim()) && (
                    <span className="ml-1.5 rounded bg-accent-100 px-1.5 py-0.5 text-xs font-semibold text-accent-700" title="셀리더 명단에 있는 분입니다. 성도 정보에서 '셀리더로 지정'을 체크해 주세요.">
                      리더 예정
                    </span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-gray-700">{m.position}</td>
                <td className="px-3 py-2.5">
                  <StageCell id={m.id} stage={m.registration_stage} />
                </td>
                <td className="px-3 py-2.5 text-gray-700">{m.registered_at}</td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={m.status} />
                </td>
                <td className="px-3 py-2.5">
                  {m.status !== "approved" && (
                    <form action={setMemberStatus} className="inline">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="status" value="approved" />
                      <button className="rounded-md bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-700">
                        승인
                      </button>
                    </form>
                  )}
                  {m.status === "pending" && (
                    <form action={setMemberStatus} className="ml-1 inline">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="status" value="rejected" />
                      <button className="rounded-md border border-gray-300 px-2.5 py-1 text-xs text-gray-600 hover:bg-gray-50">
                        반려
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {members.length === 0 && (
              <tr>
                <td colSpan={10} className="px-3 py-10 text-center text-gray-500">
                  조건에 맞는 성도가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {lastPage > 1 && (
        <nav className="mt-4 flex items-center justify-center gap-2 text-sm">
          {page > 1 && (
            <Link href={`/admin/members?${filtersToQuery(filters, { page: String(page - 1) })}`} className="rounded-md px-3 py-1.5 hover:bg-gray-100">
              ← 이전
            </Link>
          )}
          <span className="text-gray-500">
            {page} / {lastPage}
          </span>
          {page < lastPage && (
            <Link href={`/admin/members?${filtersToQuery(filters, { page: String(page + 1) })}`} className="rounded-md px-3 py-1.5 hover:bg-gray-100">
              다음 →
            </Link>
          )}
        </nav>
      )}
    </Container>
  );
}

function Sel({ name, value, label, options }: { name: string; value?: string; label: string; options: string[][] }) {
  return (
    <select name={name} defaultValue={value ?? ""} className={inputClass}>
      <option value="">{label}</option>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

function StatusBadge({ status }: { status: Profile["status"] }) {
  const style = {
    pending: "bg-accent-100 text-accent-700",
    approved: "bg-leaf-100 text-leaf-700",
    rejected: "bg-gray-100 text-gray-500",
  }[status];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>{STATUS_LABEL[status]}</span>;
}

/** 등록 단계 표시 + 다음 단계로 넘기는 버튼 */
function StageCell({ id, stage }: { id: string; stage: RegistrationStage }) {
  const next: Record<RegistrationStage, RegistrationStage | null> = {
    temporary: "education",
    education: "regular",
    regular: null,
  };
  const style = {
    temporary: "bg-gray-100 text-gray-600",
    education: "bg-accent-100 text-accent-700",
    regular: "bg-leaf-100 text-leaf-700",
  }[stage];
  const to = next[stage];
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>{STAGE_LABEL[stage]}</span>
      {to && (
        <form action={setMemberStage}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="registration_stage" value={to} />
          <button
            className="whitespace-nowrap rounded border border-gray-200 px-1.5 py-0.5 text-[11px] text-gray-500 hover:border-brand-300 hover:text-brand-700"
            title={`${STAGE_LABEL[to]}(으)로 변경`}
          >
            → {to === "education" ? "교육 시작" : "수료·정식 등록"}
          </button>
        </form>
      )}
    </span>
  );
}
