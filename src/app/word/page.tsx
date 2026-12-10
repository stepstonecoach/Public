import { redirect } from "next/navigation";
import { todayKST } from "@/lib/meditations";

export const dynamic = "force-dynamic";

/** /word → 오늘 날짜의 말씀 묵상 전체 보기 */
export default function WordIndex() {
  redirect(`/word/${todayKST()}`);
}
