"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** 새 글 표시 기간 */
export const NEW_DAYS = 3;
export type NewsKind = "notice" | "bulletin" | "prayers" | "album";
type Fresh = Partial<Record<NewsKind, boolean>>;

const isRecent = (iso: string | null | undefined) => !!iso && Date.now() - new Date(iso).getTime() < NEW_DAYS * 86400000;

let cache: Promise<Fresh> | null = null;
function loadFresh(): Promise<Fresh> {
  if (cache) return cache;
  const supabase = createClient();
  cache = !supabase
    ? Promise.resolve({})
    : Promise.resolve(supabase.rpc("news_freshness")).then(({ data }) => {
        const out: Fresh = {};
        for (const r of (data ?? []) as { kind: NewsKind; latest: string | null }[]) out[r.kind] = isRecent(r.latest);
        return out;
      }, () => ({}));
  return cache;
}

/** 교회 소식 종류별로 3일 안에 새 글이 있는지 */
export function useNewsFresh(): Fresh {
  const [fresh, setFresh] = useState<Fresh>({});
  useEffect(() => {
    let alive = true;
    loadFresh().then((f) => alive && setFresh(f));
    return () => {
      alive = false;
    };
  }, []);
  return fresh;
}

const Badge = ({ className = "" }: { className?: string }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full bg-red-600 px-1.5 py-px text-[10px] font-extrabold leading-4 tracking-wide text-white ${className}`}
    aria-label="새 글"
  >
    NEW
  </span>
);

/** 종류(kind)에 새 글이 있으면, 또는 글 하나(at)가 3일 안에 올라왔으면 빨간 NEW */
export default function NewBadge({ kind, kinds, at, className }: { kind?: NewsKind; kinds?: NewsKind[]; at?: string; className?: string }) {
  const fresh = useNewsFresh();
  const [recent, setRecent] = useState(false);
  useEffect(() => setRecent(isRecent(at)), [at]);
  const on = at ? recent : (kinds ?? (kind ? [kind] : [])).some((k) => fresh[k]);
  return on ? <Badge className={className} /> : null;
}
