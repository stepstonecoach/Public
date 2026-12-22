import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import ReadingBoard from "@/components/ReadingBoard";
import { requireApproved } from "@/lib/auth";
import { todayKST } from "@/lib/meditations";
import { getMyCheckedKeys, getMyTalents, talentYear } from "@/lib/talents";

export const metadata: Metadata = { title: "1년 성경일독" };
export const dynamic = "force-dynamic";

/** 1년 성경일독 — 날짜와 상관없이 읽은 본문을 체크, 본문 하나에 1달란트 (승인 성도) */
export default async function ReadingPage() {
  const { supabase, user } = await requireApproved("/reading");
  const year = talentYear();
  const [checked, summary] = await Promise.all([getMyCheckedKeys(supabase, user.id, year), getMyTalents(supabase, user.id, year)]);
  const month = Number(todayKST().slice(5, 7));

  return (
    <>
      <PageHeader title={`${year} 1년 성경일독`} description="날짜와 상관없이, 읽은 본문을 눌러 체크하세요. 본문 하나에 1달란트를 드립니다." />
      <Container className="mt-5 max-w-3xl sm:mt-8">
        <ReadingBoard initialChecked={checked} initialSummary={summary} initialMonth={month} />
      </Container>
    </>
  );
}
