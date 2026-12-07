import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { syncVideosWithToken } from "@/lib/videos";

export const dynamic = "force-dynamic";

/**
 * 새 설교·기도회 영상 가져오기 — Supabase 예약 작업(pg_cron)이 30분마다 호출
 * Authorization: Bearer <동기화 토큰>  (토큰 확인은 DB 함수 ingest_videos 가 함)
 */
export async function GET(request: NextRequest) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  if (!token) return Response.json({ ok: false, error: "토큰이 없습니다." }, { status: 401 });

  try {
    const result = await syncVideosWithToken(token);
    // 새 영상이 없어도 화면을 새로 그림 (관리자가 숨기거나 고친 내용도 반영)
    revalidatePath("/");
    revalidatePath("/sermons");
    return Response.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ ok: false, error: message }, { status: message === "권한이 없습니다." ? 401 : 500 });
  }
}
