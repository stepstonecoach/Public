import Container from "@/components/Container";
import { updateVideo } from "@/lib/actions/videos";
import { requireAdmin } from "@/lib/auth";
import type { Video } from "@/lib/videoTitle";
import SyncButton from "./SyncButton";
import AddVideoForm from "./AddVideoForm";
import { VIDEO_KIND_LABEL, type VideoKind } from "@/lib/videoTitle";

type Row = Video & { hidden: boolean; source: string };

export default async function AdminVideosPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { supabase } = await requireAdmin();
  const { kind: k } = await searchParams;
  const kind: VideoKind = k === "prayer" || k === "special" ? k : "sermon";
  const { data } = await supabase
    .from("videos")
    .select("video_id, kind, video_date, title, scripture, preacher, service, hidden, source")
    .eq("kind", kind)
    .order("video_date", { ascending: false })
    .limit(60);
  const rows = (data ?? []) as Row[];

  return (
    <Container className="mt-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">설교 영상</h1>
        <p className="mt-1 text-sm text-gray-500">
          유튜브에 올라온 영상을 30분마다 자동으로 가져옵니다. 제목에 &apos;주일예배&apos;가 들어간 &apos;동영상&apos;은 주일 설교로,
          &apos;기도회&apos;가 들어간 영상은 기도회로, 성탄·송구영신·고난주간·부활절·추수감사 등이 들어간 영상은 절기·특별 영상으로 분류됩니다.
          그 밖의 영상은 아래에서 주소로 직접 추가하세요. 바로 반영하려면 &apos;지금 새 영상 가져오기&apos;를 누르세요.
        </p>
      </div>
      <SyncButton />
      <AddVideoForm />

      <div className="flex gap-2 text-sm">
        {(["sermon", "prayer", "special"] as const).map((v) => [v, VIDEO_KIND_LABEL[v]] as const).map(([v, label]) => (
          <a
            key={v}
            href={`/admin/videos?kind=${v}`}
            className={`rounded-full px-3 py-1.5 font-medium ${kind === v ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-600"}`}
          >
            {label}
          </a>
        ))}
        <span className="ml-auto self-center text-xs text-gray-400">최근 60편</span>
      </div>

      <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200">
        {rows.map((v) => (
          <li key={v.video_id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm ${v.hidden ? "bg-gray-50 text-gray-400" : ""}`}>
            <span className="w-24 shrink-0 text-gray-500">{v.video_date}</span>
            <a
              href={`https://www.youtube.com/watch?v=${v.video_id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 flex-1 truncate font-medium hover:text-brand-700"
            >
              {v.title}
              <span className="ml-2 text-xs font-normal text-gray-500">{[v.scripture, v.preacher].filter(Boolean).join(" · ")}</span>
            </a>
            <form action={updateVideo} className="flex gap-1">
              <input type="hidden" name="video_id" value={v.video_id} />
              {(["sermon", "prayer", "special"] as const)
                .filter((o) => o !== kind)
                .map((o) => (
                  <button key={o} name="op" value={o} className="rounded-md px-2 py-1 text-xs text-gray-600 hover:bg-gray-100">
                    {o === "special" ? "절기로" : `${VIDEO_KIND_LABEL[o]}로`}
                  </button>
                ))}
              {v.source === "manual" && (
                <button name="op" value="delete" className="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-50">
                  지우기
                </button>
              )}
              <button name="op" value={v.hidden ? "show" : "hide"} className="rounded-md px-2 py-1 text-xs text-gray-600 hover:bg-gray-100">
                {v.hidden ? "다시 보이기" : "숨기기"}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </Container>
  );
}
