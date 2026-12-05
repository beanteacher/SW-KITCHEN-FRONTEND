// 견적 시나리오에서 고객이 보내는 요청서. 업소용 주방을 새로 차리거나 고치는 흔한 경우를 골랐다.
// E2E 를 시작할 때 데이터를 비우므로 실행마다 같은 가게 10곳이 요청한다. 주소는 실제 도로명 형식이다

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
  // 가게마다 다른 현장 사진 (위키미디어 공용의 자유 이용 사진). pnpm e2e:photos 가 e2e/assets/photos/sites 에 받는다
  sitePhoto: { url: string; license: string };
}

const road = (
  zonecode: string,
  roadAddress: string,
  jibunAddress: string,
  sido: string,
  sigungu: string,
): PostcodeAddress => ({
  zonecode,
  roadAddress,
  jibunAddress,
  userSelectedType: "R",
  sido,
  sigungu,
});

export const STORES: EstimateRequestSeed[] = [
  {
    businessType: "고기구이",
    storeState: "신규 창업",
    storeName: "숯불명가 오포점",
    openInDays: 75,
    mainMenu: "돼지갈비, 양념갈비, 물냉면",
    address: road(
      "12770",
      "경기 광주시 오포읍 문형산길 47",
      "경기 광주시 오포읍 문형리 412-3",
      "경기",
      "광주시",
    ),
    addressDetail: "1층 102호",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    storeArea: "45",
    kitchenArea: "12",
    gas: "LNG (도시가스)",
    power: "삼상 380V",
    requirement:
      "테이블 18개 규모 고깃집입니다. 국물용 가마솥 렌지, 스시 쇼케이스처럼 생긴 반찬 진열 냉장고, 2조 싱크대가 필요하고 후드와 덕트도 새로 해야 합니다.\n예산은 3,000만 원 안쪽입니다.",
    contactTime: "평일 오후 3~5시",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Quality_izakaya_in_Ebisu.jpg/1280px-Quality_izakaya_in_Ebisu.jpg",
      license: "CC0",
    },
  },
  {
    businessType: "카페·베이커리",
    storeState: "리모델링",
    storeName: "온담베이커리 정자점",
    openInDays: 40,
    mainMenu: "소금빵, 크루아상, 핸드드립 커피",
    address: road(
      "13561",
      "경기 성남시 분당구 정자일로 156",
      "경기 성남시 분당구 정자동 178-4",
      "경기",
      "성남시 분당구",
    ),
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
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Bakery-2.jpg/1280px-Bakery-2.jpg",
      license: "CC BY-SA 3.0",
    },
  },
  {
    businessType: "한식",
    storeState: "신규 창업",
    storeName: "할매순대국 장안점",
    openInDays: 30,
    mainMenu: "순대국밥, 수육, 머리고기",
    address: road(
      "02631",
      "서울 동대문구 장한로 112",
      "서울 동대문구 장안동 361-12",
      "서울",
      "동대문구",
    ),
    addressDetail: "1층",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    storeArea: "28",
    kitchenArea: "9",
    gas: "LNG (도시가스)",
    power: "단상 220V",
    requirement:
      "24시간 국밥집입니다. 육수 끓일 가마솥 렌지 2대와 작업대가 필요합니다. 기존 주방이 없는 빈 상가입니다.",
    contactTime: "오후 2~4시",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Parn%C3%AD_kulat%C3%A9_varn%C3%A9_kotle_v_prvn%C3%AD_%C5%99ad%C4%9B.jpg/1280px-Parn%C3%AD_kulat%C3%A9_varn%C3%A9_kotle_v_prvn%C3%AD_%C5%99ad%C4%9B.jpg",
      license: "CC BY-SA 4.0",
    },
  },
  {
    businessType: "일식",
    storeState: "신규 창업",
    storeName: "스시하루 광교점",
    openInDays: 60,
    mainMenu: "오마카세, 모둠초밥, 사케",
    address: road(
      "16508",
      "경기 수원시 영통구 광교중앙로 248",
      "경기 수원시 영통구 하동 1023",
      "경기",
      "수원시 영통구",
    ),
    addressDetail: "2층 205호",
    floor: { level: "지상", number: 2 },
    elevator: "있음",
    storeArea: "30",
    kitchenArea: "8",
    gas: "LNG (도시가스)",
    power: "삼상 380V",
    requirement:
      "카운터 10석 오마카세입니다. 카운터용 스시 쇼케이스 1800 사이즈와 제빙기가 꼭 필요합니다.",
    contactTime: "평일 오전 11시~오후 1시",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Magurojin_izakaya_Osaka_2022-07-20.jpg/1280px-Magurojin_izakaya_Osaka_2022-07-20.jpg",
      license: "CC BY-SA 2.0",
    },
  },
  {
    businessType: "분식",
    storeState: "리모델링",
    storeName: "엄마손분식 인계점",
    openInDays: 20,
    mainMenu: "떡볶이, 순대, 김밥",
    address: road(
      "16489",
      "경기 수원시 팔달구 인계로 166",
      "경기 수원시 팔달구 인계동 1036",
      "경기",
      "수원시 팔달구",
    ),
    addressDetail: "1층 101호",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    demolition: true,
    storeArea: "12",
    kitchenArea: "5",
    gas: "LPG",
    power: "단상 220V",
    requirement:
      "떡볶이판과 튀김기 자리를 바꾸고 테이블 매립 인덕션을 넣고 싶습니다. 영업 중이라 일요일 공사를 원합니다.",
    contactTime: "오후 3시 이후",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/Willer_Kyoto_Restaurant_Bus_kitchen.jpeg/1280px-Willer_Kyoto_Restaurant_Bus_kitchen.jpeg",
      license: "CC0",
    },
  },
  {
    businessType: "중식",
    storeState: "신규 창업",
    storeName: "홍복반점 구월점",
    openInDays: 45,
    mainMenu: "짜장면, 짬뽕, 탕수육",
    address: road("21556", "인천 남동구 인하로 501", "인천 남동구 구월동 1138-1", "인천", "남동구"),
    addressDetail: "1층",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    storeArea: "38",
    kitchenArea: "11",
    gas: "LNG (도시가스)",
    power: "삼상 380V",
    requirement:
      "중화렌지 2구와 면 삶는 솥, 대형 작업대가 필요합니다. 배달 위주라 온장고도 생각 중입니다.",
    contactTime: "평일 오전",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Din_Tai_Fung_kitchen_by_Richard_Moross_in_Singapore.jpg/1280px-Din_Tai_Fung_kitchen_by_Richard_Moross_in_Singapore.jpg",
      license: "CC BY 2.0",
    },
  },
  {
    businessType: "치킨·호프",
    storeState: "신규 창업",
    storeName: "바삭통닭 동탄호수점",
    openInDays: 35,
    mainMenu: "후라이드, 양념치킨, 생맥주",
    address: road(
      "18469",
      "경기 화성시 동탄호수공원로 20",
      "경기 화성시 오산동 1001",
      "경기",
      "화성시",
    ),
    addressDetail: "1층 108호",
    floor: { level: "지상", number: 1 },
    elevator: "있음",
    storeArea: "20",
    kitchenArea: "6",
    gas: "LNG (도시가스)",
    power: "단상 220V",
    requirement: "튀김기 2대, 염지용 작업대, 맥주 냉장고가 필요합니다. 예산은 1,200만 원입니다.",
    contactTime: "주말 오후",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/N%C3%A1%C5%99ad%C3%AD_a_n%C3%A1dob%C3%AD_pro_velkokapacitn%C3%AD_kuchyn%C4%9B.jpg/1280px-N%C3%A1%C5%99ad%C3%AD_a_n%C3%A1dob%C3%AD_pro_velkokapacitn%C3%AD_kuchyn%C4%9B.jpg",
      license: "CC BY-SA 4.0",
    },
  },
  {
    businessType: "양식",
    storeState: "리모델링",
    storeName: "트라토리아 루체 연남점",
    openInDays: 25,
    mainMenu: "파스타, 리조또, 화덕피자",
    address: road(
      "03991",
      "서울 마포구 성미산로 161",
      "서울 마포구 연남동 239-49",
      "서울",
      "마포구",
    ),
    addressDetail: "1층",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    demolition: true,
    storeArea: "26",
    kitchenArea: "8",
    gas: "LNG (도시가스)",
    power: "단상 220V",
    requirement:
      "오픈 키친으로 바꾸려고 합니다. 앞쪽 작업대는 손님에게 보여서 마감이 깔끔한 것으로 부탁드립니다.",
    contactTime: "월요일 오후(휴무일)",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Motojuku-Kyudaikanyashiki-2.jpg/1280px-Motojuku-Kyudaikanyashiki-2.jpg",
      license: "CC0",
    },
  },
  {
    businessType: "단체급식",
    storeState: "신규 창업",
    storeName: "푸른숲 구내식당",
    openInDays: 90,
    mainMenu: "한식 백반 (1일 300식)",
    address: road("34126", "대전 유성구 대학로 99", "대전 유성구 궁동 220", "대전", "유성구"),
    addressDetail: "본관 지하 1층",
    floor: { level: "지하", number: 1 },
    elevator: "있음",
    storeArea: "85",
    kitchenArea: "32",
    gas: "LNG (도시가스)",
    power: "삼상 380V",
    requirement:
      "회사 구내식당입니다. 국솥 2대, 대형 싱크대 3대, 온장고와 배식대가 필요합니다. 입찰 서류용으로 견적서가 필요합니다.",
    contactTime: "평일 오전 9시~오후 6시",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Kitchen_at_CIA_Copia.jpg/1280px-Kitchen_at_CIA_Copia.jpg",
      license: "CC0",
    },
  },
  {
    businessType: "뷔페",
    storeState: "리모델링",
    storeName: "하늘정원 웨딩뷔페",
    openInDays: 50,
    mainMenu: "한식·양식 뷔페",
    address: road("06134", "서울 강남구 테헤란로 152", "서울 강남구 역삼동 737", "서울", "강남구"),
    addressDetail: "5층",
    floor: { level: "지상", number: 5 },
    elevator: "있음",
    storeArea: "120",
    kitchenArea: "35",
    gas: "LNG (도시가스)",
    power: "삼상 380V",
    requirement:
      "뷔페 라인의 온장고와 쇼케이스를 늘리려고 합니다. 화물 엘리베이터 사용 시간은 오전 7~9시입니다.",
    contactTime: "평일 오후 2시 이후",
    sitePhoto: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Central_Restaurante_Kitchen_-_Lima%2C_Peru.jpg/1280px-Central_Restaurante_Kitchen_-_Lima%2C_Peru.jpg",
      license: "CC BY-SA 3.0",
    },
  },
];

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
