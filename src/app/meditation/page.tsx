import { redirect } from "next/navigation";
import { todayKST } from "@/lib/meditations";

export const dynamic = "force-dynamic";

/** /meditation → 오늘 날짜 묵상으로 이동 */
export default function MeditationIndexPage() {
  redirect(`/meditation/${todayKST()}`);
}
