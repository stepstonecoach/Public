import type { Metadata } from "next";
import Container from "@/components/Container";
import PageHeader from "@/components/PageHeader";

export const metadata: Metadata = { title: "GRACE + S" };

/** GRACE + S — 내용은 교회에서 받는 대로 채움 */
export default function GraceSPage() {
  return (
    <>
      <PageHeader title="GRACE + S" />
      <Container className="mt-8 max-w-3xl">
        <p className="rounded-2xl bg-gray-50 px-5 py-10 text-center text-gray-500">내용을 준비하고 있습니다.</p>
      </Container>
    </>
  );
}
