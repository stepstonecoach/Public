/**
 * 메뉴 '다음세대' — 주일학교·학생부 소개 (/next-gen#sunday-school, #youth).
 * 사진은 그레이스 사진첩(공개 저장소 albums)의 경로. 바꿀 때는 사진첩의 사진 경로로 교체.
 */
export type Dept = {
  id: string;
  name: string;
  target: string;
  lead: string;
  paragraphs: string[];
  info: { label: string; value: string }[];
  highlights: string[];
  photos: { path: string; caption: string }[];
};

export const nextGenIntro =
  "그레이스교회는 다음세대가 하나님을 예배하고 말씀 위에 바로 서도록 가정과 교회가 함께 키웁니다. 부모는 가정에서, 교사는 교회에서 같은 말씀으로 아이들을 세워 갑니다.";

export const depts: Dept[] = [
  {
    id: "sunday-school",
    name: "주일학교",
    target: "유아 · 유치 · 초등부 어린이",
    lead: "말씀을 마음에 새기고, 예배를 즐거워하는 어린이",
    paragraphs: [
      "주일학교 어린이들은 어른들과 같은 시간에 3층 비젼홀에서 함께 예배드립니다. 찬양과 말씀, 기도로 드리는 예배 속에서 하나님을 아버지로 부르는 기쁨을 배웁니다.",
      "말씀 암송을 꾸준히 이어 가며, 외운 말씀이 아이들의 생각과 삶을 다스리도록 선생님들이 한 명 한 명 이름을 불러 기도하며 돌봅니다.",
    ],
    info: [
      { label: "예배", value: "주일 오전 11:00" },
      { label: "장소", value: "3층 비젼홀" },
    ],
    highlights: ["여름성경학교", "말씀암송대회", "유아세례 · 어린이 주일"],
    photos: [
      { path: "2026-07-25/old-1051-03.jpg", caption: "여름성경학교 찬양" },
      { path: "2026-07-25/old-1051-18.jpg", caption: "말씀에 귀 기울이는 아이들" },
      { path: "2026-07-25/old-1051-14.jpg", caption: "여름성경학교 물놀이" },
      { path: "2026-10-18/old-1068-01.jpg", caption: "주일학교 말씀암송대회" },
    ],
  },
  {
    id: "youth",
    name: "학생부",
    target: "중학생 · 고등학생",
    lead: "흔들리는 시기에 예수 그리스도 위에 서는 청소년",
    paragraphs: [
      "학생부는 중·고등학생들이 함께 예배하고 말씀을 나누는 공동체입니다. 입시와 진로, 친구 관계로 고민이 많은 시기에 하나님이 주시는 비전을 붙들도록 서로 격려합니다.",
      "여름과 겨울 수련회, 아웃팅을 통해 예배의 감격을 함께 경험하고, 서로의 이야기를 들으며 믿음의 친구로 자라 갑니다.",
    ],
    info: [],
    highlights: ["하계 수련회", "동계 수련회", "아웃팅"],
    photos: [
      { path: "2026-08-05/old-1052-01.jpg", caption: "학생부 하계 수련회" },
      { path: "2026-08-05/old-1052-04.jpg", caption: "수련회 찬양 집회" },
      { path: "2026-08-05/old-1052-05.jpg", caption: "함께 드리는 예배" },
      { path: "2026-02-21/old-1016-03.jpg", caption: "동계 수련회 식탁 교제" },
    ],
  },
];
