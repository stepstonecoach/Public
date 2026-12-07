import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import MeditateButton from "@/components/MeditateButton";
import MeditationNotes from "@/components/MeditationNotes";
import { requireApproved } from "@/lib/auth";
import type { Meditation } from "@/lib/types";

export const metadata: Metadata = { title: "내 묵상 노트" };
export const dynamic = "force-dynamic";

export default async function MyMeditationNotesPage() {
  const { supabase, user } = await requireApproved("/meditation/my");
  const { data } = await supabase
    .from("meditations")
    .select("*")
    .eq("user_id", user.id)
    .order("meditation_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);
  const items = (data ?? []) as Meditation[];

  return (
    <Container className="mt-10 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">내 묵상 노트</h1>
          <p className="mt-1 text-sm text-gray-500">
            지금까지 {items.length}편의 묵상을 기록했습니다. ·{" "}
            <Link href="/meditation" className="text-brand-700 hover:underline">
              오늘의 본문·해설 보기
            </Link>
          </p>
        </div>
        <MeditateButton />
      </div>
      <div className="mt-8">
        <MeditationNotes items={items} emptyText="아직 기록한 묵상이 없습니다. 오늘의 말씀으로 첫 묵상을 남겨 보세요." />
      </div>
    </Container>
  );
}
