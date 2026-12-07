import Link from "next/link";
import MeditateButton from "@/components/MeditateButton";

/** 홈 화면의 "오늘의 묵상" 카드 — 버튼을 누르면 오른쪽에 묵상 패널이 열림 */
export default function MeditationCard() {
  return (
    <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 to-leaf-100 p-6 md:flex-row md:items-center">
      <div>
        <p className="text-sm font-medium text-accent-700">성서유니온 매일성경</p>
        <p className="mt-1 text-lg font-bold text-gray-900">오늘의 말씀으로 하루를 시작하세요</p>
        <p className="mt-1 text-sm text-gray-600">
          본문을 왼쪽 창에 띄워 읽고, 오른쪽 창에 묵상과 기도를 기록합니다.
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
