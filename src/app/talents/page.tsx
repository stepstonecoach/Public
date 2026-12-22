import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { TalentIcon } from "@/components/TalentPopup";
import { requireApproved } from "@/lib/auth";
import { getMyTalents, talentYear } from "@/lib/talents";
import { planLabel, PLAN_TOTAL } from "@/data/readingPlan";

export const metadata: Metadata = { title: "내 달란트" };
export const dynamic = "force-dynamic";

const kst = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));
const md = (ymd: string) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}`;

type Item = { at: string; kind: "reading" | "meditation"; text: string };

/** 내 달란트 — 올해 성경일독 + 그날 묵상 노트 */
export default async function TalentsPage() {
  const { supabase, user, profile } = await requireApproved("/talents");
  const year = talentYear();
  const [summary, { data: checks }, { data: meds }] = await Promise.all([
    getMyTalents(supabase, user.id, year),
    supabase.from("reading_checks").select("plan_key, created_at").eq("user_id", user.id).eq("year", year).order("created_at", { ascending: false }).limit(20),
    supabase
      .from("meditations")
      .select("meditation_date, created_at")
      .eq("user_id", user.id)
      .gte("meditation_date", `${year}-01-01`)
      .lte("meditation_date", `${year}-12-31`)
      .order("created_at", { ascending: false })
      .limit(60),
  ]);

  const items: Item[] = [];
  for (const c of (checks ?? []) as { plan_key: string; created_at: string }[]) {
    items.push({ at: c.created_at, kind: "reading", text: `성경일독 · ${planLabel(c.plan_key)}` });
  }
  const seen = new Set<string>();
  for (const m of (meds ?? []) as { meditation_date: string; created_at: string }[]) {
    if (kst(m.created_at) !== m.meditation_date || seen.has(m.meditation_date)) continue;
    seen.add(m.meditation_date);
    items.push({ at: m.created_at, kind: "meditation", text: `묵상 노트 · ${md(m.meditation_date)}` });
  }
  items.sort((a, b) => b.at.localeCompare(a.at));
  const recent = items.slice(0, 20);
  const pct = Math.round((summary.reading / PLAN_TOTAL) * 100);

  return (
    <>
      <PageHeader title="내 달란트" description="성경일독 본문 하나, 그날 남긴 묵상 노트 하나마다 1달란트. 새해에 새로 시작합니다." />
      <Container className="mt-5 max-w-3xl sm:mt-8">
        <section className="flex items-center gap-4 rounded-3xl bg-accent-100 px-5 py-5 sm:px-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-accent-500 text-white">
            <TalentIcon size={36} />
          </div>
          <div>
            <p className="text-sm font-semibold text-accent-700">
              {profile.name || "성도"}님의 {year}년 달란트
            </p>
            <p className="text-4xl font-extrabold leading-tight text-accent-700">
              {summary.total}
              <span className="ml-1 text-lg">달란트</span>
            </p>
          </div>
        </section>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Link href="/reading" className="rounded-2xl border border-brand-100 bg-white p-4 hover:bg-brand-50">
            <p className="text-sm font-bold text-leaf-700">성경일독</p>
            <p className="mt-1 text-3xl font-extrabold text-gray-900">{summary.reading}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-leaf-100">
              <div className="h-full bg-leaf-500" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {summary.reading} / {PLAN_TOTAL} 본문
            </p>
          </Link>
          <div className="rounded-2xl border border-brand-100 bg-white p-4">
            <p className="text-sm font-bold text-brand-700">묵상 노트</p>
            <p className="mt-1 text-3xl font-extrabold text-gray-900">{summary.meditation}</p>
            <p className="mt-2 text-xs text-gray-500">그날 말씀에 그날 남긴 노트만 적립 (하루 1번)</p>
          </div>
        </div>

        <section className="mt-5 rounded-2xl border border-brand-100 bg-white px-4 py-2 sm:px-5">
          <h2 className="py-2 text-base font-bold text-gray-900">최근 적립 내역</h2>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">
              아직 적립 내역이 없습니다.{" "}
              <Link href="/reading" className="font-semibold text-brand-700 underline">
                성경일독
              </Link>
              부터 시작해 보세요.
            </p>
          ) : (
            <ul>
              {recent.map((it, i) => (
                <li key={i} className="flex items-center gap-2.5 border-t border-gray-100 py-3 first:border-t-0">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${it.kind === "reading" ? "bg-leaf-500" : "bg-brand-500"}`} aria-hidden />
                  <span className="flex-1 text-sm text-gray-800">{it.text}</span>
                  <span className="text-xs text-gray-500">{md(kst(it.at))}</span>
                  <b className="w-8 text-right text-sm text-accent-700">+1</b>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Container>
    </>
  );
}
