import Link from "next/link";
import Container from "@/components/Container";
import { inputClass } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { setMemberStatus } from "@/lib/actions/admin";
import { ageOf, applyMemberFilters, filtersToQuery, parseMemberFilters } from "@/lib/members";
import { BAPTISM, DISTRICTS, GENDERS, POSITIONS, ROLE_LABEL, STATUS_LABEL } from "@/data/memberFields";
import type { Profile } from "@/lib/types";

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

      {/* 검색 조건 (GET 폼 — 주소창에 조건이 남아 공유·새로고침 가능) */}
      <form method="get" className="mt-6 grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input
          name="q"
          defaultValue={filters.q}
          placeholder="이름·휴대폰·이메일·주소·가족·메모"
          className={`${inputClass} sm:col-span-2 lg:col-span-2`}
        />
        <Sel name="status" value={filters.status} label="상태" options={Object.entries(STATUS_LABEL)} />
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
              {["이름", "휴대폰", "생년월일(나이)", "성별", "교구/구역", "직분", "신급", "등록일", "상태", ""].map((h) => (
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
                <td className="px-3 py-2.5 text-gray-700">{m.district}</td>
                <td className="px-3 py-2.5 text-gray-700">{m.position}</td>
                <td className="px-3 py-2.5 text-gray-700">{m.baptism}</td>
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
