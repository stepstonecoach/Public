import Image from "next/image";
import Link from "next/link";
import { thumbnailUrl, type Video } from "@/lib/videoTitle";

/** 첫 화면용 최신 영상 카드 — 누르면 설교 페이지의 해당 구역으로 */
export default function SermonCard({ video, label, href }: { video: Video; label: string; href: string }) {
  return (
    <Link
      href={href}
      className="group block overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
    >
      <div className="relative aspect-video bg-gray-100">
        <Image
          src={thumbnailUrl(video.video_id)}
          alt=""
          fill
          sizes="(min-width: 640px) 50vw, 100vw"
          className="object-cover transition group-hover:scale-[1.02]"
        />
        <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">{label}</span>
      </div>
      <div className="p-4">
        <p className="text-xs font-medium text-accent-700">
          {video.video_date.replace(/-/g, ".")}
          {video.preacher && ` · ${video.preacher}`}
        </p>
        <h3 className="mt-1 line-clamp-2 font-semibold text-gray-900 group-hover:text-brand-700">{video.title}</h3>
        {video.scripture && <p className="mt-0.5 line-clamp-1 text-sm text-gray-500">{video.scripture}</p>}
      </div>
    </Link>
  );
}
