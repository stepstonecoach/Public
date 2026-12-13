import { redirect } from "next/navigation";

/** 온라인 헌금은 예배 안내 하단으로 옮김 (예전 주소 유지) */
export default function OfferingPage() {
  redirect("/guide#offering");
}
