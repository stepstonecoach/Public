import Link from "next/link";

/** 홈 화면의 "오늘의 묵상" 안내 카드 (본문은 로그인한 성도에게만 보임) */
export default function MeditationCard() {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 to-leaf-100 p-6 sm:flex-row sm:items-center">
      <div>
        <p className="text-sm font-medium text-accent-700">매일성경 · 개역개정</p>
        <p className="mt-1 text-lg font-bold text-gray-900">오늘의 말씀으로 하루를 시작하세요</p>
        <p className="mt-1 text-sm text-gray-600">본문을 읽고, 묵상을 기록하고, 담임목사 해설을 함께 나눕니다.</p>
      </div>
      <Link
        href="/meditation"
        className="shrink-0 rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700"
      >
        오늘 묵상하기
      </Link>
    </div>
  );
}
