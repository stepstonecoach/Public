import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";
import { getSession } from "@/lib/auth";
import { STAGE_LABEL } from "@/data/memberFields";
import MyInfoForm from "./MyInfoForm";

export const metadata: Metadata = { title: "내 정보" };
export const dynamic = "force-dynamic";

/** 내 정보 — 교인등록(교적카드)을 낸 뒤에도 본인이 고칠 수 있음 */
export default async function AccountPage() {
  const { supabase, user, profile } = await getSession();
  if (!user) redirect("/login?next=/account");
  if (!profile || !profile.privacy_agreed_at) redirect("/signup");

  let photoUrl: string | null = null;
  if (profile.photo_path) {
    const { data } = await supabase.storage.from("member-photos").createSignedUrl(profile.photo_path, 3600);
    photoUrl = data?.signedUrl ?? null;
  }

  const statusLabel = profile.status === "approved" ? "승인" : profile.status === "rejected" ? "반려" : "승인 대기";

  return (
    <>
      <PageHeader title="내 정보" description="교인등록 때 적은 내용을 고칠 수 있습니다. 바꾼 내용은 교회 교적에 바로 반영됩니다." />
      <Container className="mt-6 max-w-3xl sm:mt-8">
        <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-brand-100 bg-brand-50/50 p-4 text-sm sm:grid-cols-4">
          <Info label="로그인 이메일" value={profile.email || user.email || "-"} wide />
          <Info label="소속기관" value={profile.cell || "미배정"} />
          <Info label="등록 단계" value={STAGE_LABEL[profile.registration_stage as keyof typeof STAGE_LABEL] ?? "-"} />
          <Info label="사이트 이용" value={statusLabel} />
          <Info label="교인번호" value={profile.member_no || "-"} />
          <Info label="본 교회 등록일" value={profile.registered_at || "-"} />
        </dl>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-2">
          <p className="text-xs text-gray-500">위 항목(소속기관·등록 단계·교인번호·등록일)은 교회에서 관리합니다. 바꿔야 하면 교회 사무실에 말씀해 주세요.</p>
          <Link href="/reset-password" className="shrink-0 rounded-lg border border-brand-300 px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            비밀번호 바꾸기
          </Link>
        </div>
        <MyInfoForm member={profile} photoUrl={photoUrl} />
      </Container>
    </>
  );
}

function Info({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="mt-0.5 break-all font-semibold text-gray-900">{value}</dd>
    </div>
  );
}
