import { redirect } from "next/navigation";
import { getBulletins } from "@/lib/news";

export const dynamic = "force-dynamic";

/** 메인 메뉴 '교회 소식' → 가장 최근 주보 */
export default async function LatestBulletin() {
  const { items } = await getBulletins(1);
  redirect(items[0] ? `/news/bulletin/${items[0].id}` : "/news?tab=bulletin");
}
