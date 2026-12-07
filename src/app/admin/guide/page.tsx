import Link from "next/link";
import Container from "@/components/Container";
import { guideSecretFields } from "@/data/guide";
import { requireAdmin } from "@/lib/auth";
import GuideSecretsForm from "./GuideSecretsForm";

export default async function AdminGuidePage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("guide_secrets").select("key, value");
  const values = Object.fromEntries(((data ?? []) as { key: string; value: string }[]).map((r) => [r.key, r.value]));

  return (
    <Container className="mt-8 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">그레이스 가이드 · 비밀번호 관리</h1>
      <p className="mt-1 text-sm text-gray-500">
        와이파이와 시설 비밀번호는{" "}
        <Link href="/guide" className="text-brand-700 hover:underline">
          그레이스 가이드
        </Link>
        에서 승인된 성도가 로그인했을 때만 보입니다. 비밀번호를 바꾸면 여기서 고쳐 주세요. 비우면 &apos;-&apos;로 표시됩니다.
      </p>
      <GuideSecretsForm fields={guideSecretFields} values={values} />
    </Container>
  );
}
