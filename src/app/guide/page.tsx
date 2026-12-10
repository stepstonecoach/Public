import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import WorshipTable from "@/components/WorshipTable";
import { church } from "@/data/church";
import CopyButton from "@/components/CopyButton";
import { facilities, facilityRules, guideIntro, onlineEtiquette, worshipEtiquette, worshipIntro } from "@/data/guide";
import { getSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "그레이스 가이드" };
export const dynamic = "force-dynamic";

export default async function GuidePage() {
  // 비밀번호·와이파이는 승인된 성도에게만
  let secrets: Record<string, string> | null = null;
  let isAdmin = false;
  if (isSupabaseConfigured) {
    const { supabase, profile } = await getSession();
    isAdmin = profile?.role === "admin" && profile.status === "approved";
    if (profile?.status === "approved" && profile.privacy_agreed_at) {
      const { data } = await supabase.from("guide_secrets").select("key, value");
      secrets = Object.fromEntries(((data ?? []) as { key: string; value: string }[]).map((r) => [r.key, r.value]));
    }
  }
  const locked = (
    <span className="text-xs text-gray-400">
      🔒{" "}
      <Link href="/login?next=/guide" className="underline hover:text-brand-700">
        로그인
      </Link>
      한 성도만
    </span>
  );
  const code = (key?: string) => (!key ? "-" : secrets ? secrets[key] || "-" : locked);

  return (
    <>
      <PageHeader title="그레이스 가이드" description="은혜의 생활 가이드 — 교회 생활과 시설 이용 안내" />
      <Container className="mt-6 max-w-5xl space-y-9 sm:mt-10 sm:space-y-12">
        <Section title={["그레이스교회", "은혜의 생활 가이드"]}>
          <p className="leading-7 text-gray-700">{guideIntro}</p>
        </Section>

        {/* 예배 안내 (메인 메뉴 '예배안내'를 여기로 합침 — /worship → /guide#worship) */}
        <Section id="worship" title={["그레이스교회", "예배 안내"]}>
          <div className="space-y-1 leading-7 text-gray-700">
            {worshipIntro.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
        </Section>
        <div className="-mt-5">
          <WorshipTable />
        </div>

        <div className="grid gap-7 lg:ml-[16rem] lg:grid-cols-2">
          <Rules title="예배 에티켓" items={worshipEtiquette.map((text) => ({ text }))} />
          <Rules title="온라인 예배 에티켓" items={onlineEtiquette.map((text) => ({ text }))} />
        </div>

        {/* 온라인 헌금 */}
        <section id="offering" className="scroll-mt-24 rounded-2xl border border-accent-300 bg-accent-100/40 p-5 lg:ml-[16rem]">
          <h3 className="font-bold text-gray-900">온라인 헌금 안내</h3>
          <p className="mt-1.5 text-sm leading-6 text-gray-700">{church.offering.intro}</p>
          <p className="mt-3 text-sm leading-6 text-gray-700">
            · {church.offering.note}
            <br />
            <span className="text-gray-500">{church.offering.example}</span>
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-brand-900">
            <span className="font-bold">온라인 헌금 계좌 :</span>
            <span className="text-lg font-semibold">
              {church.offering.bank} {church.offering.account}
            </span>
            <span className="text-sm text-gray-600">(예금주: {church.offering.holder})</span>
            <CopyButton text={`${church.offering.bank} ${church.offering.account}`} label="계좌복사" />
          </p>
        </section>

        {/* 교회 시설 안내 */}
        <Section title={["그레이스교회", "교회 시설 안내"]}>
          <div className="rounded-2xl bg-brand-50 px-4 py-3">
            <p className="font-bold text-gray-900">교회 내 와이파이</p>
            <dl className="mt-2 grid grid-cols-[3rem_1fr] gap-y-1 text-gray-700">
              <dt className="font-semibold">ID</dt>
              <dd>{secrets ? secrets.wifi_id || "-" : locked}</dd>
              <dt className="font-semibold">PW</dt>
              <dd>{secrets ? secrets.wifi_pw || "-" : locked}</dd>
            </dl>
          </div>
        </Section>

        <div className="-mt-5">
          {/* 휴대폰: 카드 */}
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 md:hidden">
            {facilities.map((f) => (
              <li key={f.name} className="px-3.5 py-2">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-brand-800">
                    {f.name} <span className="text-xs font-normal text-gray-500">{f.floor}</span>
                  </span>
                  {f.codeKey && <span className="text-sm text-gray-800">{code(f.codeKey)}</span>}
                </p>
                <p className="text-xs text-gray-500">{f.use}</p>
              </li>
            ))}
          </ul>
          {/* 넓은 화면: 표 */}
          <div className="hidden overflow-hidden rounded-xl border border-gray-100 md:block">
            <table className="w-full text-left">
              <thead className="bg-brand-700 text-white">
                <tr>
                  {["이름", "위치", "용도", "비밀번호"].map((h) => (
                    <th key={h} className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {facilities.map((f) => (
                  <tr key={f.name} className="hover:bg-brand-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{f.name}</td>
                    <td className="px-4 py-3 text-gray-700">{f.floor}</td>
                    <td className="px-4 py-3 text-gray-700">{f.use}</td>
                    <td className="px-4 py-3 text-gray-700">{code(f.codeKey)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* 관리자에게만: 비밀번호·와이파이 고치기 (관리자 메뉴에는 없음) */}
          {isAdmin && (
            <p className="mt-3 text-right text-sm">
              <Link href="/admin/guide" className="font-semibold text-brand-700 hover:underline">
                비밀번호·와이파이 수정 →
              </Link>
            </p>
          )}
          {!secrets && (
            <p className="mt-3 text-sm text-gray-500">
              비밀번호와 와이파이 정보는 승인된 성도가{" "}
              <Link href="/login?next=/guide" className="font-semibold text-brand-700 hover:underline">
                로그인
              </Link>
              하면 보입니다.
            </p>
          )}
        </div>

        <div className="grid gap-7 lg:ml-[16rem] lg:grid-cols-2">
          {facilityRules.map((r) => (
            <Rules key={r.title} title={r.title} items={r.items} />
          ))}
        </div>
      </Container>
    </>
  );
}

function Section({ id, title, children }: { id?: string; title: [string, string]; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-3 lg:grid-cols-[16rem_1fr] lg:gap-10">
      <h2 className="border-l-[5px] border-brand-700 pl-3 text-xl font-bold leading-snug text-gray-900 sm:text-3xl">
        {title[0]}
        <br />
        {title[1]}
      </h2>
      <div className="lg:pt-1">{children}</div>
    </section>
  );
}

function Rules({ title, items }: { title: string; items: { text: string; sub?: string }[] }) {
  return (
    <div>
      <h3 className="mb-2 text-base font-bold text-gray-900 sm:text-lg">{title}</h3>
      <ol className="space-y-1 text-[15px] text-gray-700">
        {items.map((it, i) => (
          <li key={i} className="flex gap-1.5 leading-6">
            <span className="w-5 shrink-0 font-semibold text-brand-700">{i + 1}.</span>
            <span>
              {it.text}
              {it.sub && <span className="block text-sm text-gray-500">({it.sub})</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
