/**
 * 그레이스 가이드 (은혜의 생활 가이드) 내용
 * ※ 비밀번호·와이파이 같은 값은 여기에 적지 마세요 (공개 저장소). DB guide_secrets 에서 관리합니다.
 */

export const guideIntro = "그레이스교회에 등록하신 교인들께 교회의 각종 이용 시설과 안내를 드립니다.";

export const worshipIntro = [
  "하나님은 말씀으로 우리를 만나 주시고,",
  "우리는 찬양과 기도로 그 사랑에 응답합니다.",
  "기쁨이 가득한 날에도, 마음이 무거운 날에도 함께 드리는 예배를 통해 하나님의 은혜와 평안을 누리며 세상을 살아갈 새 힘을 얻으시길 소망합니다.",
];

export const worshipEtiquette = [
  "예배 10분 전에 오셔서 안내팀을 따라 앞자리부터 앉아 주세요. 잠시 마음을 모아 예배를 위해 기도해요.",
  "성경책이 필요하시면 2층 안내데스크에서 빌리실 수 있습니다. 예배 후에 제자리에 놓아 주세요.",
  "휴대전화는 무음으로 바꾸거나 전원을 꺼 주세요. 서로 반가운 인사는 예배 후에 나눠요.",
  "예배 중에는 가급적 자리를 지키며 인도자를 따라 찬양과 기도, 말씀에 함께해 주세요.",
];

export const onlineEtiquette = [
  "가족과 함께 예배드릴 자리를 정하고 단정한 옷차림으로 성경책과 찬송가를 준비해 주세요.",
  "10분 전에 접속해 영상과 소리를 확인하고, 하나님의 은혜를 기대하며 기도로 예배를 준비해요.",
  "예배가 끝날 때까지 가급적 자리를 지키며 찬양과 기도를 비롯한 모든 순서에 마음을 다해 참여해 주세요.",
];

/** 시설 목록 — codeKey 가 있으면 DB guide_secrets 의 값(비밀번호·열쇠 위치)을 승인 성도에게만 보여 줌 */
export type Facility = { name: string; floor: string; use: string; codeKey?: string };

export const facilities: Facility[] = [
  { name: "그레이스홀 (본당)", floor: "2층", use: "주일 예배 및 각종 예배", codeKey: "door_grace_hall" },
  { name: "자모실", floor: "2층", use: "주일 예배 및 각종 예배" },
  { name: "비젼홀", floor: "3층", use: "주일학교 예배 및 청년부 모임" },
  { name: "샬롬홀", floor: "3층", use: "주일 1부 예배 및 중보기도회" },
  { name: "목양실", floor: "3층", use: "담임목사 업무 및 목양 공간" },
  { name: "사무실", floor: "3층", use: "교역자 및 사무 공간", codeKey: "door_office" },
  { name: "카페테리아", floor: "3층", use: "조리 및 식사 공간" },
  { name: "화장실 (여)", floor: "2층", use: "여자 화장실", codeKey: "restroom_women" },
  { name: "화장실 (남)", floor: "3층", use: "남자 화장실", codeKey: "restroom_men" },
  { name: "청소도구실", floor: "3층", use: "청소도구 보관", codeKey: "cleaning_room" },
  { name: "3층 창고", floor: "3층", use: "비품 및 자재 보관", codeKey: "storage_3f" },
  { name: "2층 창고", floor: "2층", use: "비품 및 자재 보관", codeKey: "storage_2f" },
  { name: "옥상", floor: "R층", use: "냉·난방기 실외기", codeKey: "rooftop" },
];

/** 관리자 화면에서 고칠 수 있는 값 목록 (순서대로 표시) */
export const guideSecretFields: { key: string; label: string }[] = [
  { key: "wifi_id", label: "교회 와이파이 이름(ID)" },
  { key: "wifi_pw", label: "교회 와이파이 비밀번호" },
  ...facilities.filter((f) => f.codeKey).map((f) => ({ key: f.codeKey!, label: `${f.name} 비밀번호·열쇠` })),
];

export const facilityRules: { title: string; items: { text: string; sub?: string }[] }[] = [
  {
    title: "예배시설 (그레이스홀, 비젼홀, 샬롬홀)",
    items: [
      { text: "아름다운 성전을 깨끗하고 아름답게 이용해 주세요." },
      {
        text: "본당에는 음식물 반입을 금합니다.",
        sub: "생수 반입만 가능하며 뚜껑 있는 컵이나 텀블러만 사용 가능합니다. 주일예배 때 생수는 2층 안내팀에 준비되어 있습니다.",
      },
      { text: "음향, 영상, 공조 시설은 각 담당자가 관리합니다.", sub: "도움이 필요하신 경우 각 담당자에게 문의해 주세요." },
      { text: "사용하신 물품(의자, 성경책 등)은 제자리에 놔둬 주세요." },
      { text: "마지막으로 나가실 때는 냉·난방기 전원을 꼭 꺼주시고 소등을 확인해 주세요." },
    ],
  },
  {
    title: "화장실",
    items: [
      { text: "사용 시 쓰레기는 휴지통에 버려주시고 청결하게 이용해 주세요." },
      { text: "동절기에는 동파 방지를 위해 물이 조금씩 흐르도록 수도꼭지를 조금 열어주세요.", sub: "동파가 자주 됩니다." },
    ],
  },
  {
    title: "창고 및 청소도구실",
    items: [
      { text: "창고에 구비된 물품으로는 각종 청소도구와 청소기, 화단 정리 도구, 각종 기자재 등이 있습니다." },
      { text: "창고의 물건을 사용하신 후에는 반드시 제자리에 놓아주세요." },
      { text: "나가실 때는 창고 문이 잠겨 있는지 꼭 확인해 주세요." },
    ],
  },
  {
    title: "주방 및 카페테리아",
    items: [
      { text: "종이컵 사용을 자제해 주시고, 사용하시면 하루 1인 1컵을 사용해 주세요.", sub: "사용 컵에 개인 이름을 적어 사용해 주세요." },
      { text: "주방에서 조리 시 사용하신 그릇과 주방도구는 사용 후 깨끗하게 씻어 제자리에 놔둬 주세요." },
      { text: "음식물 쓰레기는 싱크대 서랍에 비치된 음식물 쓰레기 봉투에 담아 1층 주차장에 마련된 음식물 쓰레기 수거함에 버려주세요." },
    ],
  },
  {
    title: "옥상",
    items: [
      { text: "옥상은 성도들의 교제 공간으로 활용됩니다." },
      { text: "옥상을 이용하실 때는 안전을 위해 아이들만 남아 있지 않도록 항상 주의해 주세요." },
      { text: "바닥의 방수층이 깨지지 않도록 날카로운 물건 등으로 바닥에 흠집이 나지 않게 주의해 주세요." },
    ],
  },
];
