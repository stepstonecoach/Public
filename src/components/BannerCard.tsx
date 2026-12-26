/** 배너 팝업 공용: 색 테마와 그림 (첫 화면 팝업·관리자 미리보기) */

export type BannerTheme = "night" | "xmas" | "dawn";

export type BannerRow = {
  id: string;
  theme: BannerTheme;
  kicker: string;
  title: string;
  subtitle: string;
  when_text: string;
  where_text: string;
  extra: string;
  button_label: string;
  button_href: string;
  start_date: string | null;
  end_date: string | null;
};

export const BANNER_THEMES: Record<BannerTheme, { name: string; hint: string; bg: string; fg: string; accent: string; label: string; btnBg: string; btnFg: string }> = {
  night: { name: "밤하늘", hint: "송구영신·저녁 예배", bg: "#13284a", fg: "#ffffff", accent: "#f2c46b", label: "#b06d12", btnBg: "#13284a", btnFg: "#ffffff" },
  xmas: { name: "성탄", hint: "성탄절", bg: "#7d1d2b", fg: "#ffffff", accent: "#f6dfa0", label: "#7d1d2b", btnBg: "#7d1d2b", btnFg: "#ffffff" },
  dawn: { name: "새벽", hint: "신년·부활절·추수감사", bg: "#e3f2fa", fg: "#12324a", accent: "#b06d12", label: "#b06d12", btnBg: "#237aa3", btnFg: "#ffffff" },
};

/** 배너 바탕 그림 — 밤하늘(달·별), 성탄(별), 새벽(해·언덕) */
export function BannerArt({ theme }: { theme: BannerTheme }) {
  const cls = "pointer-events-none absolute inset-0 h-full w-full";
  if (theme === "xmas")
    return (
      <svg className={cls} viewBox="0 0 400 260" preserveAspectRatio="xMaxYMin slice" aria-hidden>
        <path d="M338 26 l6 16 l17 1 l-13 10 l5 16 l-15 -9 l-15 9 l5 -16 l-13 -10 l17 -1z" fill="#f6dfa0" />
        <circle cx="40" cy="34" r="2" fill="#f6dfa0" opacity="0.7" />
        <circle cx="240" cy="90" r="1.5" fill="#fff" opacity="0.6" />
        <circle cx="130" cy="150" r="1.5" fill="#f6dfa0" opacity="0.6" />
        <circle cx="300" cy="190" r="1.2" fill="#fff" opacity="0.5" />
      </svg>
    );
  if (theme === "dawn")
    return (
      <svg className={cls} viewBox="0 0 400 260" preserveAspectRatio="xMaxYMax slice" aria-hidden>
        <circle cx="330" cy="170" r="48" fill="#f7ae3f" opacity="0.9" />
        <path d="M0 210 C 100 180, 220 200, 400 176 L 400 260 L 0 260 Z" fill="#bfe3f2" />
      </svg>
    );
  return (
    <svg className={cls} viewBox="0 0 400 260" preserveAspectRatio="xMaxYMin slice" aria-hidden>
      <circle cx="40" cy="30" r="1.4" fill="#f2c46b" />
      <circle cx="96" cy="62" r="1" fill="#fff" opacity="0.7" />
      <circle cx="160" cy="22" r="1.2" fill="#fff" opacity="0.6" />
      <circle cx="230" cy="48" r="1.6" fill="#f2c46b" />
      <circle cx="300" cy="18" r="1" fill="#fff" opacity="0.8" />
      <circle cx="270" cy="120" r="1" fill="#f2c46b" opacity="0.8" />
      <circle cx="20" cy="150" r="1.1" fill="#fff" opacity="0.5" />
      <circle cx="180" cy="200" r="1.2" fill="#fff" opacity="0.5" />
      <circle cx="340" cy="62" r="32" fill="none" stroke="#f2c46b" strokeWidth="1" opacity="0.35" />
      <path d="M328 42 a26 26 0 1 0 28 37 a21 21 0 1 1 -28 -37z" fill="#f2c46b" opacity="0.9" />
    </svg>
  );
}
