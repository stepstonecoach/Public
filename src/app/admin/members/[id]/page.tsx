import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/Container";
import { requireAdmin } from "@/lib/auth";
import type { Profile } from "@/lib/types";
import MemberEditForm from "./MemberEditForm";

export default async function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const member = data as Profile;

  return (
    <Container className="mt-8 max-w-3xl">
      <Link href="/admin/members" className="text-sm text-brand-600 hover:text-brand-800">
        ← 성도 목록
      </Link>
      <h1 className="mt-4 text-2xl font-bold text-gray-900">{member.name || "(이름 없음)"}</h1>
      <p className="mt-1 text-sm text-gray-500">
        {member.email} · 가입 {member.created_at.slice(0, 10)}
        {member.privacy_agreed_at && ` · 개인정보 동의 ${member.privacy_agreed_at.slice(0, 10)}`}
      </p>
      <MemberEditForm member={member} />
    </Container>
  );
}
