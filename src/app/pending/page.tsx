import Link from "next/link";
import { redirect } from "next/navigation";
import Container from "@/components/Container";
import { getSession } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";

export const dynamic = "force-dynamic";

export default async function PendingPage() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");
  if (profile && !profile.privacy_agreed_at) redirect("/signup");
  if (profile?.status === "approved") redirect("/meditation");

  const rejected = profile?.status === "rejected";

  return (
    <Container className="mt-20 max-w-lg text-center">
      <h1 className="text-2xl font-bold text-gray-900">{rejected ? "등록이 승인되지 않았습니다" : "승인을 기다리고 있습니다"}</h1>
      <p className="mt-4 leading-7 text-gray-600">
        {rejected
          ? "자세한 내용은 교회 사무실로 문의해 주세요."
          : `${profile?.name ?? ""}님, 임시 등록이 완료되었습니다. 새가족팀이 새가족반 교육 일정을 안내해 드리며, 교회에서 확인 후 승인하면 매일묵상을 이용하실 수 있습니다.`}
      </p>
      {!rejected && (
        <p className="mt-6">
          <Link href="/account" className="inline-block rounded-lg border border-brand-300 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            등록한 내 정보 보기·고치기
          </Link>
        </p>
      )}
      <form action={logout} className="mt-8">
        <button className="text-sm text-gray-500 underline hover:text-gray-700">로그아웃</button>
      </form>
    </Container>
  );
}
