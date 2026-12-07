import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import type { Profile } from "@/lib/types";
import { CELLS } from "@/data/memberFields";
import MemberEditForm from "./MemberEditForm";

export default async function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const member = data as Profile;
  const { data: cellRows } = await supabase.from("profiles").select("cell").not("cell", "is", null);
  const cells = [...new Set([...CELLS, ...((cellRows ?? []) as { cell: string }[]).map((r) => r.cell)])].sort((a, b) =>
    a.localeCompare(b, "ko"),
  );

  // 교적 사진 (비공개 저장소 → 1시간짜리 임시 주소)
  const photoUrl = member.photo_path
    ? (await supabase.storage.from("member-photos").createSignedUrl(member.photo_path, 3600)).data?.signedUrl ?? null
    : null;

  return (
    <Container className="mt-8 max-w-3xl">
      <Link href="/admin/members" className="text-sm text-brand-600 hover:text-brand-800">
        ← 성도 목록
      </Link>
      <div className="mt-4 flex items-center gap-4">
        <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100 text-xs text-gray-400">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt={`${member.name} 교적 사진`} className="h-full w-full object-cover" />
          ) : (
            "사진 없음"
          )}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{member.name || "(이름 없음)"}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {member.email} · 가입 {member.created_at.slice(0, 10)}
            {member.member_no && ` · 교인번호 ${member.member_no}`}
          </p>
          {member.visit_requested && (
            <span className="mt-2 inline-block rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-semibold text-accent-700">
              목회자 심방 희망
            </span>
          )}
        </div>
      </div>
      <MemberEditForm member={member} cells={cells} />
    </Container>
  );
}
