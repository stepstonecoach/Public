/**
 * 설교 페이지 '다음세대와 함께' 카드 (주일 설교를 가정에서 자녀와 나누도록 요약).
 * 매주 새 카드를 배열 맨 앞에 추가(최신이 먼저). 요절은 개역개정(대한성서공회 사용 허락) 한 절만 적음.
 * videoId: 그 주일 설교 유튜브 영상 id (목록 썸네일용, 없으면 생략)
 */
export type NextGenLine = { when: string; guide: string; text: string; icon: "wake" | "meal" | "road" | "sleep" };
export type NextGenWeek = {
  sermonDate: string;
  sermonTitle: string;
  videoId?: string;
  theme: string;
  themeRef: string;
  verse: string;
  verseRef: string;
  lines: NextGenLine[];
};

export const nextGenWeeks: NextGenWeek[] = [
  {
  sermonDate: "2026-12-13",
  sermonTitle: "건강한 교회의 본질을 위하여",
  videoId: "UMbimgQ6alE",
  theme: "어려움을 디딤돌 삼아, 뿌리부터 튼튼하게 세워 가는 건강한 교회",
  themeRef: "행 6:1-7",
  verse: "하나님의 말씀이 점점 왕성하여 예루살렘에 있는 제자의 수가 더 심히 많아지고 허다한 제사장의 무리도 이 도에 복종하니라",
  verseRef: "행 6:7",
  lines: [
    {
      icon: "wake",
      when: "일어날 때",
      guide: "매일 아침 자녀를 이렇게 격려해 주세요.",
      text: "오늘 어려운 일이 생겨도 하나님은 그 일을 디딤돌로 쓰신단다.",
    },
    {
      icon: "meal",
      when: "앉았을 때",
      guide: "식사 중에 대화로 이 진리를 가르쳐 주세요.",
      text: "나무는 뿌리가 튼튼해야 열매를 맺지? 우리도 말씀과 기도로 먼저 뿌리를 내리자.",
    },
    {
      icon: "road",
      when: "길을 갈 때",
      guide: "차에서나 길을 갈 때 이런 대화를 나누어 보세요.",
      text: "교회에서 도움이 필요한 친구가 있다면, 네가 할 수 있는 일은 뭘까?",
    },
    {
      icon: "sleep",
      when: "누웠을 때",
      guide: "잠자리에서 자녀를 안고 기도해 주세요.",
      text: "성령님, 우리 아이를 지혜로 채워 주셔서 교회를 세우는 일꾼이 되게 해 주세요.",
    },
  ],
  },
];
