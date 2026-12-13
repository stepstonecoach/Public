/** GRACE MINISTRY + S — 교회 소식 > GRACE + S 페이지 내용 (2026.12.6 주일설교) */
/** focus: 중점 사역 (진한 색 띠 + 표시) */
export const focusLabel = "(2027년 중점 사역)";

export const graceS: { letter: string; word: string; meaning: string; ministry: string; focus?: boolean }[] = [
  { letter: "G", word: "Glorify", meaning: "하나님을 높이다", ministry: "예배사역", focus: true },
  { letter: "R", word: "Relate", meaning: "그리스도 안에서 하나 되다", ministry: "소그룹사역" },
  { letter: "A", word: "Act", meaning: "사랑으로 섬기다", ministry: "섬김·구제사역" },
  { letter: "C", word: "Connect", meaning: "복음으로 생명을 살리다", ministry: "전도·선교사역" },
  { letter: "E", word: "Equip", meaning: "제자를 세우다", ministry: "양육·교육사역", focus: true },
];

export const graceSupport = { letter: "S", word: "Support", meaning: "사역을 가능하게 하다", ministry: "행정·재정·시설·미디어 등" };

/** GRACE + S 사역 소개 (메뉴 GRACE+S 하위 6개 → /news/grace-s#id). 사진은 public/grace-s/ */
export type GraceMinistry = {
  id: string; letter: string; word: string; area: string; menu: string;
  title: string; text: string; photo: string; focus?: boolean;
};

export const graceSections: { no: string; title: string; items: GraceMinistry[] }[] = [
  {
    no: "01",
    title: "예배와 교제, 그리고 섬김",
    items: [
      { id: "glorify", letter: "G", word: "Glorify", area: "예배", menu: "G-Glorify 예배사역", focus: true, photo: "/grace-s/g.jpg",
        title: "하나님을 높입니다",
        text: "주일마다 하나님의 말씀을 듣고 찬양과 기도로 응답합니다. 성찬을 나눌 때마다 우리를 위해 자신을 내어 주신 예수님을 기억합니다." },
      { id: "relate", letter: "R", word: "Relate", area: "소그룹", menu: "R-Relate 소그룹사역", photo: "/grace-s/r.jpg",
        title: "그리스도 안에서 하나 됩니다",
        text: "예배당에서 나란히 앉았던 우리가 ‘셀’이라는 작은 모임에서 서로 마주 앉습니다. 말씀에 비추어 한 주를 돌아보고, 한 사람씩 이름을 불러 기도합니다." },
      { id: "act", letter: "A", word: "Act", area: "섬김·구제", menu: "A-Act 섬김·구제사역", photo: "/grace-s/a.jpg",
        title: "사랑으로 섬깁니다",
        text: "“제가 아기를 안고 있을게요. 따뜻할 때 드세요.” 한 끼를 편히 먹도록 곁을 내어 줍니다. 어려움을 겪는 이웃에게 필요한 것을 묻고 시간과 물질을 나눕니다." },
    ],
  },
  {
    no: "02",
    title: "복음을 전하고 제자를 세우는 일",
    items: [
      { id: "connect", letter: "C", word: "Connect", area: "전도·선교", menu: "C-Connect 전도·선교사역", photo: "/grace-s/c.jpg",
        title: "복음으로 생명을 살립니다",
        text: "마음에 떠오르는 한 사람을 위해 기도하며 예수님을 전합니다. 주안의 이웃을 예배에 초대하고, 먼 곳에서 복음을 전하는 선교사들과 기도와 후원으로 함께합니다." },
      { id: "equip", letter: "E", word: "Equip", area: "양육·교육", menu: "E-Equip 양육·교육사역", focus: true, photo: "/grace-s/e.jpg",
        title: "예수님의 제자를 세웁니다",
        text: "“엄마는 오늘 어떤 말씀 들었어?” 아이의 물음에 어른도 자신이 들은 말씀을 들려줍니다. 가정과 교회에서 온 세대가 함께 성경을 배우고 예수님을 따르는 법을 익힙니다." },
      { id: "support", letter: "+S", word: "Support", area: "행정·재정·시설·미디어", menu: "+S-Support 행정·재정·시설·미디어", photo: "/grace-s/s.jpg",
        title: "모든 사역을 뒷받침합니다",
        text: "처음 오신 분이 예배실을 찾도록 안내문을 살피고, 맨 뒷자리에서도 말씀이 잘 들리는지 확인합니다. 공간을 돌보고 헌금을 투명하게 관리해 각 사역에 필요한 것을 제때 준비합니다." },
    ],
  },
];
