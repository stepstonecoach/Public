// 예배와 첫 방문 안내에서 사용하는 장식용 그림입니다.
export const icons = {
  clock: (
    <svg
      className="wi wi-clock"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6.7v5.6l3.5 2.2" />
    </svg>
  ),
  door: (
    <svg
      className="wi wi-door"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M3 21h18M6 20V3h12v17M6 3l8 3v14M11 13v1" />
    </svg>
  ),
  pin: (
    <svg
      className="wi wi-pin"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.8" />
    </svg>
  ),
  stream: (
    <svg viewBox="0 0 22 16" fill="none" aria-hidden="true">
      <rect width="22" height="16" rx="4" fill="var(--color-brand-800)" />
      <path fill="white" d="M9 4.5L15 8L9 11.5Z" />
    </svg>
  ),
  calendar: (
    <svg
      className="wi wi-calendar"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2" />
    </svg>
  ),
  book: (
    <svg
      className="wi wi-book"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M2 5c3-1.5 7-1.5 10 .5C15 3.5 19 3.5 22 5v14c-3-1.5-7-1.5-10 .5C9 17.5 5 17.5 2 19ZM12 5.5v14M7 8v5m-2-3h4" />
    </svg>
  ),
  gift: (
    <svg
      className="wi wi-gift"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M3 6h18v14H3ZM3 6l9 7 9-7M6 3h12" />
    </svg>
  ),
  desk: (
    <svg
      viewBox="0 0 120 88"
      className="scene"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="var(--color-brand-900)"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2.25"
    >
      <path
        fill="var(--color-brand-100)"
        stroke="none"
        d="M7 58C-5 34 14 16 37 16Q73-12 103 21Q124 48 102 71L19 72Z"
      />
      <path fill="white" d="M31 73V12Q31 9 34 9H78Q81 9 81 12V73ZM38 73V16H74V73Z" fill-rule="evenodd" />
      <path stroke="none" fill="var(--color-accent-100)" d="M38 16H74V73H38Z" />
      <path fill="var(--color-accent-300)" d="M38 16 64 23V81L38 73Z" />
      <path d="M44 25l14 4v22l-14-3Z" stroke="var(--color-accent-500)" />
      <path d="M57 56h2" strokeWidth="3" />
      <path d="M19 73H38M66 73H103M18 79h14m41-1h10M92 21l6-6m-5 14 10-1M19 32h-7m9-8-5-5" />
      <path
        d="M90 58Q96 49 91 38M92 49Q103 47 106 37Q95 36 92 49ZM92 54Q82 55 83 43Q92 45 92 54Z"
        fill="var(--color-leaf-500)"
      />
      <path fill="white" d="M84 58H100L98 73H86Z" />
      <path d="M63 31h-3m-13 0h-2" stroke="none" />
    </svg>
  ),
  congregation: (
    <svg
      viewBox="0 0 120 88"
      className="scene"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="var(--color-brand-900)"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2.25"
    >
      <path
        stroke="none"
        fill="var(--color-leaf-100)"
        d="M6 59Q-1 36 22 21Q46 0 69 20Q113 9 112 50Q112 73 95 72H23Q10 72 6 59Z"
      />
      <path
        d="M63 11C57 2 46 11 63 21C81 10 69 3 63 11Z"
        fill="var(--color-accent-300)"
        stroke="var(--color-accent-500)"
      />
      <path d="M13 72V61Q14 47 31 46H41Q55 47 57 60V72" fill="white" />
      <path d="M28 47l8 9 8-9M24 62v10" />
      <rect x="24" y="18" width="24" height="29" rx="12" fill="var(--color-accent-100)" />
      <path
        fill="color-mix(in srgb, var(--color-brand-900) 70%, rgb(53% 53% 53%))"
        d="M24 32C19 10 50 12 48 30Q39 28 37 23Q31 30 24 32Z"
      />
      <path d="M32 38q3 4 7 0" />
      <path
        fill="color-mix(in srgb, var(--color-brand-900) 70%, rgb(53% 53% 53%))"
        d="M66 52Q72 47 71 33Q71 18 84 18Q98 18 99 34Q99 47 105 52Q91 61 66 52Z"
      />
      <path fill="var(--color-leaf-500)" d="M65 72V59Q68 47 83 47Q101 47 105 61L106 72Z" />
      <path fill="var(--color-accent-100)" d="M74 32Q83 30 85 25Q88 30 95 32V35A10.5 12 0 0 1 74 35Z" />
      <path d="M81 38q3 4 7 0M96 61v11" />
      <path d="M44 72Q45 59 59 59Q73 59 74 72Z" fill="var(--color-accent-300)" />
      <circle cx="59" cy="49" r="10.5" fill="var(--color-accent-100)" />
      <path
        d="M48 49C46 33 70 33 70 48Q63 47 62 43Q55 49 48 49Z"
        fill="color-mix(in srgb, var(--color-brand-900) 70%, rgb(53% 53% 53%))"
      />
      <path d="M56 53q3 3 6 0M6 72h105M13 32l-5-4m6 10H7m98-8 4-5m-2 11h7" />
    </svg>
  ),
  teaTime: (
    <svg
      viewBox="0 0 120 88"
      className="scene"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="var(--color-brand-900)"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2.25"
    >
      <path
        stroke="none"
        fill="var(--color-accent-100)"
        d="M5 52Q10 23 40 22Q57 1 81 19Q116 22 112 53Q107 72 87 72H24Q6 72 5 52Z"
      />
      <path
        d="M77 64C78 44 84 30 98 18M83 36Q71 34 76 20Q88 23 83 36ZM90 25Q88 13 100 8Q104 20 90 25ZM84 39Q94 28 104 35Q99 46 84 39Z"
        fill="var(--color-leaf-500)"
      />
      <path fill="white" d="M16 39H63V50A18 18 0 0 1 45 68H34A18 18 0 0 1 16 50Z" />
      <path d="M16 43Q2 40 7 52Q9 57 17 57M29 30q-5-4 0-9m9 9c-8-6 8-10 0-17m10 17q-5-4 0-9" />
      <path
        d="M39 50C32 42 25 53 39 60C53 53 45 42 39 50Z"
        fill="var(--color-accent-300)"
        stroke="var(--color-accent-500)"
      />
      <path d="M54 47H96V54A14 14 0 0 1 82 68H68A14 14 0 0 1 54 54Z" fill="var(--color-brand-200)" />
      <path d="M96 50q12-3 10 6c-1 4-7 6-12 6M55 53H95M9 69H107L102 74H14ZM31 79h57M10 29h6m-2-6 4 3" />
      <path d="M60 32q4-4 1-9m7 10c5-6-4-8 0-14" />
    </svg>
  ),
  card: (
    <svg
      className="wi wi-card"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect x="2" y="4.5" width="20" height="15" rx="2" />
      <circle cx="8" cy="10" r="1.8" />
      <path d="M4.9 16a3.1 3.1 0 0 1 6.2 0M14 10h5m-5 4h3" />
    </svg>
  ),
  tea: (
    <svg
      className="wi wi-tea"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M3 9h14v4.2a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 10h2a3 3 0 1 1 0 6h-2.5M2 21h17M8 6C6 4.4 9 3.6 8 2m4 4c-2-1.6 1-2.4 0-4" />
    </svg>
  ),
  family: (
    <svg
      className="wi wi-family"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <circle cx="12" cy="8" r="3" />
      <path d="M6.5 20v-1a5.5 5.5 0 0 1 11 0v1M6 6a3 3 0 0 0 0 6m12-6a3 3 0 0 1 0 6M5 14a5 5 0 0 0-3.5 5M19 14a5 5 0 0 1 3.5 5" />
    </svg>
  ),
};
