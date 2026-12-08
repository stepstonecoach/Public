import Link from "next/link";
import MeditateButton from "@/components/MeditateButton";

/** 홈 화면의 "오늘의 묵상" 카드 — 버튼을 누르면 위(본문)·아래(묵상) 묵상 창이 열림 */
export default function MeditationCard() {
  return (
    <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 to-leaf-100 p-6 md:flex-row md:items-center">
      <div>
        <p className="text-lg font-bold text-gray-900">오늘의 말씀으로 하루를 시작하세요</p>
        <p className="mt-1 text-sm text-gray-600">
          <span className="lg:hidden">묵상 창 위쪽에서 본문을 읽고, 아래쪽에 묵상과 기도를 기록합니다.</span>
          <span className="hidden lg:inline">왼쪽에서 본문을 읽고, 오른쪽에 묵상과 기도를 기록합니다. 오른쪽 아래에서 성도들의 은혜 나눔도 볼 수 있습니다.</span>
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <MeditateButton />
        <Link
          href="/meditation/my"
          className="rounded-lg border border-brand-200 bg-white px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-50"
        >
          내 묵상 노트
        </Link>
      </div>
    </div>
  );
}
