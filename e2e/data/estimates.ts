// 견적 시나리오에서 고객이 보내는 요청서와 담당자가 넣는 품목. 업소용 주방을 새로 차리거나 고치는 흔한 경우를 골랐다

export interface PostcodeAddress {
  zonecode: string;
  roadAddress: string;
  jibunAddress: string;
  userSelectedType: "R" | "J";
  sido: string;
  sigungu: string;
}

export interface EstimateRequestSeed {
  businessType: string;
  storeState: "신규 창업" | "리모델링";
  storeName: string;
  // 오늘부터 며칠 뒤
  openInDays: number;
  mainMenu: string;
  address: PostcodeAddress;
  addressDetail: string;
  floor: { level: "지상" | "지하"; number: number };
  elevator: "있음" | "없음";
  demolition?: boolean;
  storeArea: string;
  kitchenArea: string;
  gas: "LNG (도시가스)" | "LPG" | "미확인";
  power: "단상 220V" | "삼상 380V" | "미확인";
  requirement: string;
  contactTime: string;
  // 올릴 사진·도면 (e2e/assets 그림, 올릴 때 이름)
  files: { asset: string; name: string }[];
}

export const BBQ_OPEN: EstimateRequestSeed = {
  businessType: "고기구이",
  storeState: "신규 창업",
  storeName: "숯불명가 오포점",
  openInDays: 75,
  mainMenu: "돼지갈비, 양념갈비, 물냉면",
  address: {
    zonecode: "12770",
    roadAddress: "경기 광주시 오포읍 문형산길 47",
    jibunAddress: "경기 광주시 오포읍 문형리 412-3",
    userSelectedType: "R",
    sido: "경기",
    sigungu: "광주시",
  },
  addressDetail: "1층 102호",
  floor: { level: "지상", number: 1 },
  elevator: "없음",
  storeArea: "45",
  kitchenArea: "12",
  gas: "LNG (도시가스)",
  power: "삼상 380V",
  requirement:
    "테이블 18개 규모 고깃집입니다. 초벌용 그리들, 테이블 냉장고, 2조 싱크대가 필요하고 주방 후드와 덕트도 새로 해야 합니다.\n예산은 3,000만 원 안쪽으로 생각하고 있습니다.",
  contactTime: "평일 오후 3~5시",
  files: [{ asset: "detail2", name: "주방_도면.png" }],
};

export const BAKERY_REMODEL: EstimateRequestSeed = {
  businessType: "카페·베이커리",
  storeState: "리모델링",
  storeName: "온담베이커리 정자점",
  openInDays: 40,
  mainMenu: "소금빵, 크루아상, 핸드드립 커피",
  address: {
    zonecode: "13561",
    roadAddress: "경기 성남시 분당구 정자일로 156",
    jibunAddress: "경기 성남시 분당구 정자동 178-4",
    userSelectedType: "R",
    sido: "경기",
    sigungu: "성남시 분당구",
  },
  addressDetail: "지하 1층 B105호",
  floor: { level: "지하", number: 1 },
  elevator: "있음",
  demolition: true,
  storeArea: "22",
  kitchenArea: "7.5",
  gas: "LPG",
  power: "단상 220V",
  requirement:
    "영업 중인 매장인데 오븐 옆 작업대와 벽선반을 바꾸고 싶습니다. 기존 작업대 2개는 철거해 주세요.",
  contactTime: "오전 10시 이전",
  files: [],
};

// 담당자가 직접 넣는 주문제작 품목
export const CUSTOM_ITEMS = [
  { itemName: "주방 후드 (덕트 포함)", spec: "3000*1200*600", quantity: "1", unitPrice: "1850000" },
  { itemName: "가스 배관 공사", spec: "LNG 15m", quantity: "1", unitPrice: "650000" },
];

// 담당자 변경에 쓰는 직원. 없으면 직원 계정 화면에서 만든다
export const SECOND_STAFF = {
  userId: "jihoonpark",
  name: "박지훈",
  phone: "01024187730",
  password: "Jihoon!2026",
};
