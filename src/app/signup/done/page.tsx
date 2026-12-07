import Link from "next/link";
import Container from "@/components/Container";

export default function SignupDonePage() {
  return (
    <Container className="mt-20 max-w-lg text-center">
      <h1 className="text-2xl font-bold text-gray-900">등록 신청이 접수되었습니다</h1>
      <p className="mt-4 leading-7 text-gray-600">
        입력하신 이메일로 인증 메일을 보냈습니다.
        <br />
        메일의 링크를 누르면 <b>임시 등록</b>이 완료됩니다. 새가족팀이 새가족반 교육 일정을 안내해 드리며,
        교회에서 확인 후 승인하면 매일묵상을 이용하실 수 있습니다.
      </p>
      <Link href="/" className="mt-8 inline-block rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700">
        홈으로
      </Link>
    </Container>
  );
}
