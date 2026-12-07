import Container from "@/components/Container";
import { updateVideo } from "@/lib/actions/videos";
import { requireAdmin } from "@/lib/auth";
import type { Video } from "@/lib/videoTitle";
import SyncButton from "./SyncButton";

type Row = Video & { hidden: boolean };

export default async function AdminVideosPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { supabase } = await requireAdmin();
  const { kind: k } = await searchParams;
  const kind = k === "prayer" ? "prayer" : "sermon";
  const { data } = await supabase
    .from("videos")
    .select("video_id, kind, video_date, title, scripture, preacher, service, hidden")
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
          &apos;기도회&apos;가 들어간 영상은 기도회로 분류됩니다. 바로 반영하려면 아래 버튼을 누르세요.
        </p>
      </div>
      <SyncButton />

      <div className="flex gap-2 text-sm">
        {[
          ["sermon", "주일 설교"],
          ["prayer", "기도회"],
        ].map(([v, label]) => (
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
              <button name="op" value={kind === "sermon" ? "prayer" : "sermon"} className="rounded-md px-2 py-1 text-xs text-gray-600 hover:bg-gray-100">
                {kind === "sermon" ? "기도회로" : "주일 설교로"}
              </button>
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
