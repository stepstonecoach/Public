"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { SocialProvider } from "@/lib/social";

const STYLE: Record<string, string> = {
  kakao: "bg-[#FEE500] text-[#191919] hover:brightness-95",
  "custom:naver": "bg-[#03C75A] text-white hover:brightness-95",
  google: "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50",
};

function Logo({ id }: { id: string }) {
  if (id === "kakao")
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
        <path fill="#191919" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.3-2.8c.5.1.9.1 1.4.1 5.5 0 10-3.6 10-8S17.5 3 12 3z" />
      </svg>
    );
  if (id === "custom:naver")
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
        <path fill="#fff" d="M16.3 12.8 7.4 0H0v24h7.7V11.2L16.6 24H24V0h-7.7z" />
      </svg>
    );
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** 카카오·네이버·구글로 계속하기 — 처음이면 가입, 이미 가입했으면 로그인 */
export default function SocialLogin({ providers, next, title }: { providers: SocialProvider[]; next: string; title?: string }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  if (providers.length === 0) return null;

  const start = async (p: SocialProvider) => {
    setError("");
    const supabase = createClient();
    if (!supabase) return setError("회원 기능이 아직 설정되지 않았습니다.");
    setBusy(p.id);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: p.id as never,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setBusy("");
      setError(`${p.label} 로그인을 시작하지 못했습니다: ${error.message}`);
    }
  };

  return (
    <div>
      {title && <p className="mb-3 text-center text-sm font-medium text-gray-600">{title}</p>}
      <div className="grid gap-2">
        {providers.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => start(p)}
            disabled={!!busy}
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition disabled:opacity-60 ${STYLE[p.id] ?? STYLE.google}`}
          >
            <Logo id={p.id} />
            {busy === p.id ? "이동하는 중…" : `${p.label}로 계속하기`}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
