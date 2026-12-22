import Link from "next/link";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import { FIRST_TALENT_YEAR, loadTalentRows, parseTalentFilters } from "@/lib/talentAdmin";
import { talentYear } from "@/lib/talents";
import { todayKST } from "@/lib/meditations";
import { PLAN_TOTAL } from "@/data/readingPlan";

type Search = { year?: string; q?: string; cell?: string; sort?: string };

const kstDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));

/** 관리자 — 달란트 현황 (성경일독 체크 + 그날 묵상 노트, 연도별) */
export default async function AdminTalentsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { supabase } = await requireAdmin();
  const thisYear = talentYear();
  const f = parseTalentFilters(await searchParams, thisYear);
  const { rows, all, error } = await loadTalentRows(supabase, f);

  const today = todayKST();
  const totalTalents = all.reduce((s, r) => s + r.total, 0);
  const todayActive = all.filter((r) => r.last_at && kstDay(r.last_at) === today).length;
  const cells = [...new Set(all.map((r) => r.cell ?? "").filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
  const years = Array.from({ length: thisYear - FIRST_TALENT_YEAR + 1 }, (_, i) => thisYear - i);

  const qs = new URLSearchParams({ year: String(f.year), sort: f.sort });
  if (f.q) qs.set("q", f.q);
  if (f.cell) qs.set("cell", f.cell);
  const lastLabel = (iso: string | null) => {
    if (!iso) return "";
    const d = kstDay(iso);
    return d === today ? "오늘" : `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  };

  return (
    <Container className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">달란트 현황</h1>
          <p className="mt-1 text-sm text-gray-600">성경일독 본문 체크 1개 = 1달란트(한 해 최대 {PLAN_TOTAL}) · 그날 말씀에 그날 남긴 묵상 노트 = 1달란트. 새해에 새로 시작합니다.</p>
        </div>
        <a
          href={`/admin/talents/export?${qs}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-leaf-700 bg-white px-4 py-2 text-sm font-bold text-leaf-700 hover:bg-leaf-100"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          엑셀로 내려받기
        </a>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={`${f.year} 참여 성도`} value={`${all.length}명`} />
        <Stat label="전체 달란트" value={String(totalTalents)} tone="text-accent-700" />
        <Stat label="성경일독 체크 합계" value={String(all.reduce((s, r) => s + r.reading, 0))} tone="text-leaf-700" />
        <Stat label="오늘 적립한 성도" value={f.year === thisYear ? `${todayActive}명` : "-"} tone="text-brand-700" />
      </div>

      <form className="mt-5 flex flex-wrap items-center gap-2" action="/admin/talents">
        <input
          type="search"
          name="q"
          defaultValue={f.q}
          placeholder="이름 검색"
          aria-label="이름 검색"
          className="min-w-0 flex-1 basis-48 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <select name="year" defaultValue={String(f.year)} aria-label="연도" className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
          {years.map((y) => (
            <option key={y} value={y}>
              {y}년
            </option>
          ))}
        </select>
        <select name="cell" defaultValue={f.cell} aria-label="소속" className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
          <option value="">전체 소속</option>
          {cells.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select name="sort" defaultValue={f.sort} aria-label="정렬" className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
          <option value="total">달란트 많은 순</option>
          <option value="name">이름순</option>
          <option value="recent">최근 적립순</option>
        </select>
        <button type="submit" className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">
          보기
        </button>
        {(f.q || f.cell) && (
          <Link href={`/admin/talents?year=${f.year}`} className="text-sm text-gray-500 underline">
            조건 지우기
          </Link>
        )}
      </form>

      {error ? (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">불러오지 못했습니다: {error}</p>
      ) : rows.length === 0 ? (
        <p className="mt-6 rounded-xl bg-gray-50 px-4 py-8 text-center text-gray-500">아직 적립한 성도가 없습니다.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-gray-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th scope="col" className="w-14 px-3 py-2.5 text-center font-semibold">순위</th>
                <th scope="col" className="px-3 py-2.5 text-left font-semibold">이름</th>
                <th scope="col" className="px-3 py-2.5 text-left font-semibold">소속</th>
                <th scope="col" className="w-[30%] px-3 py-2.5 text-left font-semibold">성경일독</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">묵상 노트</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">합계</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">최근 적립</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.user_id} className="border-t border-gray-100">
                  <td className={`px-3 py-2.5 text-center ${f.sort === "total" && i < 3 ? "font-extrabold text-accent-700" : "text-gray-500"}`}>{i + 1}</td>
                  <th scope="row" className="px-3 py-2.5 text-left font-semibold text-gray-900">
                    <Link href={`/admin/members/${r.user_id}`} className="hover:text-brand-700 hover:underline">
                      {r.name || "(이름 없음)"}
                    </Link>
                  </th>
                  <td className="px-3 py-2.5 text-gray-600">{r.cell ?? ""}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-leaf-100">
                        <div className="h-full bg-leaf-500" style={{ width: `${Math.round((r.reading / PLAN_TOTAL) * 100)}%` }} />
                      </div>
                      <span className="w-10 text-right font-bold text-leaf-700">{r.reading}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right">{r.meditation}</td>
                  <td className="px-3 py-2.5 text-right font-extrabold text-accent-700">{r.total}</td>
                  <td className="px-3 py-2.5 text-right text-gray-500">{lastLabel(r.last_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  );
}

function Stat({ label, value, tone = "text-gray-900" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-brand-100 bg-white p-4">
      <p className="text-xs text-gray-600 sm:text-sm">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${tone}`}>{value}</p>
    </div>
  );
}
