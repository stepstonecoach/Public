import Image from "next/image";
import type { Sermon } from "@/lib/youtube";
import { formatDate } from "@/lib/format";

export default function SermonCard({ sermon }: { sermon: Sermon }) {
  return (
    <a
      href={sermon.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
    >
      <div className="relative aspect-video bg-gray-100">
        <Image
          src={sermon.thumbnail}
          alt=""
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition group-hover:scale-[1.02]"
        />
      </div>
      <div className="p-4">
        <time dateTime={sermon.publishedAt} className="text-xs font-medium text-accent-700">
          {formatDate(sermon.publishedAt)}
        </time>
        <h3 className="mt-1 line-clamp-2 font-semibold text-gray-900 group-hover:text-brand-700">
          {sermon.title}
        </h3>
      </div>
    </a>
  );
}
