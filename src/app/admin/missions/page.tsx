import Link from "next/link";
import Container from "@/components/Container";
import { deleteMission } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/auth";
import { getAllCells, getMissions } from "@/lib/cells";
import { formatDateTime } from "@/lib/format";
import { AddMissionForm, MissionPrayerForm } from "./forms";
import MissionPhotoForm from "./MissionPhotoForm";

export default async function AdminMissionsPage() {
  const { supabase } = await requireAdmin();
  const [missions, cells] = await Promise.all([getMissions(), getAllCells()]);
  // 선교사 가정 사진 미리보기 (비공개 저장소 → 서명 주소)
  const photoPaths = missions.map((m) => m.photo_path).filter((p): p is string => !!p);
  const photoUrls = new Map<string, string>();
  if (photoPaths.length) {
    const { data } = await supabase.storage.from("mission-photos").createSignedUrls(photoPaths, 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) photoUrls.set(d.path, d.signedUrl);
  }

  return (
    <Container className="mt-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">선교기도제목</h1>
      <p className="mt-1 text-sm text-gray-500">
        여기에서 고친 기도제목이 연결된 셀의 주간 셀보고서에 바로 보입니다. 셀과 선교지 연결은{" "}
        <Link href="/admin/cells" className="text-brand-700 hover:underline">
          소속기관 관리
        </Link>
        에서 바꿉니다.
      </p>

      <div className="mt-6 space-y-5">
        {missions.map((m) => {
          const linked = cells.filter((c) => c.mission_id === m.id).map((c) => (c.is_active ? c.name : `${c.name}(숨김)`));
          return (
            <section key={m.id} className="rounded-2xl border border-gray-200 bg-white p-5">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm text-gray-500">
                  연결된 셀: <b className="text-gray-800">{linked.length ? linked.join(", ") : "없음"}</b>
                </p>
                <p className="text-xs text-gray-400">{m.prayer_updated_at ? `기도제목 업데이트 ${formatDateTime(m.prayer_updated_at)}` : "기도제목 미입력"}</p>
              </div>
              <MissionPrayerForm mission={m} />
              <MissionPhotoForm missionId={m.id} name={m.name} url={m.photo_path ? (photoUrls.get(m.photo_path) ?? null) : null} />
              <details className="mt-3 text-right">
                <summary className="inline-block cursor-pointer list-none text-xs text-gray-400 hover:text-red-600">선교지 삭제</summary>
                <form action={deleteMission} className="mt-2 inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm">
                  <input type="hidden" name="id" value={m.id} />
                  <span className="text-red-700">연결된 셀은 &apos;선교지 없음&apos;이 됩니다. 삭제할까요?</span>
                  <button className="rounded-md bg-red-600 px-3 py-1 font-semibold text-white">삭제</button>
                </form>
              </details>
            </section>
          );
        })}
      </div>

      <AddMissionForm />
    </Container>
  );
}
