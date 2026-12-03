// 견적 시나리오에서 고객이 보내는 요청서. 업소용 주방을 새로 차리거나 고치는 흔한 경우를 골랐다.
// 가게 20곳 가운데 실행마다 10곳을 차례로 쓴다 (지난 실행과 겹치지 않게). 주소는 실제 도로명 형식이다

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
  // 현장 사진을 붙이는가 (e2e/assets/site-kitchen.jpg)
  sitePhoto?: boolean;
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
    sitePhoto: true,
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
    sitePhoto: true,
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
    sitePhoto: true,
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
    sitePhoto: true,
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
  },
  {
    businessType: "한식",
    storeState: "신규 창업",
    storeName: "청기와 냉면 일산점",
    openInDays: 55,
    mainMenu: "평양냉면, 녹두전, 만두",
    address: road(
      "10403",
      "경기 고양시 일산동구 중앙로 1275",
      "경기 고양시 일산동구 장항동 868",
      "경기",
      "고양시 일산동구",
    ),
    addressDetail: "1층 103호",
    floor: { level: "지상", number: 1 },
    elevator: "있음",
    storeArea: "33",
    kitchenArea: "10",
    gas: "LNG (도시가스)",
    power: "삼상 380V",
    requirement:
      "냉면 육수냉장고(슬러시) 2대와 면 뽑는 기계 자리가 필요합니다. 여름 오픈이라 일정이 중요합니다.",
    contactTime: "평일 오후 4시 이후",
  },
  {
    businessType: "카페·베이커리",
    storeState: "신규 창업",
    storeName: "모래알카페 송도점",
    openInDays: 42,
    mainMenu: "빙수, 크로플, 스페셜티 커피",
    address: road("21984", "인천 연수구 센트럴로 160", "인천 연수구 송도동 23-3", "인천", "연수구"),
    addressDetail: "1층 112호",
    floor: { level: "지상", number: 1 },
    elevator: "있음",
    storeArea: "18",
    kitchenArea: "5",
    gas: "미확인",
    power: "단상 220V",
    requirement:
      "빙수 전문이라 눈꽃 제빙기가 꼭 필요합니다. 작업대 하나와 벽선반도 같이 부탁드립니다.",
    contactTime: "언제든 문자 주세요",
  },
  {
    businessType: "고기구이",
    storeState: "리모델링",
    storeName: "한우마당 천안점",
    openInDays: 28,
    mainMenu: "한우 등심, 육회, 된장찌개",
    address: road(
      "31116",
      "충남 천안시 서북구 불당21로 67",
      "충남 천안시 서북구 불당동 1488",
      "충남",
      "천안시 서북구",
    ),
    addressDetail: "1층",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    demolition: true,
    storeArea: "52",
    kitchenArea: "14",
    gas: "LPG",
    power: "삼상 380V",
    requirement:
      "고기 숙성 냉장고 옆 작업대를 바꾸고 2조 싱크대를 하나 더 놓고 싶습니다. 기존 싱크대는 철거해 주세요.",
    contactTime: "오전 10~11시",
  },
  {
    businessType: "분식",
    storeState: "신규 창업",
    storeName: "꼬마김밥 해운대점",
    openInDays: 21,
    mainMenu: "꼬마김밥, 어묵탕, 라면",
    address: road(
      "48094",
      "부산 해운대구 해운대해변로 264",
      "부산 해운대구 우동 627",
      "부산",
      "해운대구",
    ),
    addressDetail: "1층 7호",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    storeArea: "10",
    kitchenArea: "4",
    gas: "LPG",
    power: "단상 220V",
    requirement:
      "작은 매장이라 테이블 매립 인덕션 2구와 600 작업대 정도면 됩니다. 중고도 괜찮습니다.",
    contactTime: "오후 1~3시",
  },
  {
    businessType: "중식",
    storeState: "리모델링",
    storeName: "만리장성 수성점",
    openInDays: 33,
    mainMenu: "코스요리, 깐풍기, 해물짬뽕",
    address: road(
      "42110",
      "대구 수성구 동대구로 341",
      "대구 수성구 범어동 177-1",
      "대구",
      "수성구",
    ),
    addressDetail: "2층",
    floor: { level: "지상", number: 2 },
    elevator: "있음",
    demolition: true,
    storeArea: "65",
    kitchenArea: "18",
    gas: "LNG (도시가스)",
    power: "삼상 380V",
    requirement:
      "코스요리 주방이라 화구가 부족합니다. 렌지 교체와 함께 후드 덕트 청소도 같이 가능한지 궁금합니다.",
    contactTime: "평일 오후 3~5시",
  },
  {
    businessType: "치킨·호프",
    storeState: "리모델링",
    storeName: "골목호프 신림점",
    openInDays: 18,
    mainMenu: "노가리, 골뱅이무침, 생맥주",
    address: road(
      "08754",
      "서울 관악구 신림로 330",
      "서울 관악구 신림동 1433-63",
      "서울",
      "관악구",
    ),
    addressDetail: "지하 1층",
    floor: { level: "지하", number: 1 },
    elevator: "없음",
    storeArea: "24",
    kitchenArea: "5",
    gas: "LPG",
    power: "단상 220V",
    requirement:
      "지하라 장비 반입이 좁은 계단입니다. 작업대와 냉장고 폭을 미리 맞춰 주셨으면 합니다.",
    contactTime: "오후 5시 이후",
    sitePhoto: true,
  },
  {
    businessType: "일식",
    storeState: "리모델링",
    storeName: "라멘 이치방 전주점",
    openInDays: 27,
    mainMenu: "돈코츠라멘, 차슈동, 교자",
    address: road(
      "54999",
      "전북 전주시 완산구 전주객사3길 22",
      "전북 전주시 완산구 고사동 1-12",
      "전북특별자치도",
      "전주시 완산구",
    ),
    addressDetail: "1층",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    storeArea: "16",
    kitchenArea: "6",
    gas: "LNG (도시가스)",
    power: "단상 220V",
    requirement:
      "돈코츠 육수를 18시간 끓여서 가마솥 렌지 화력이 중요합니다. 면 삶는 솥 자리도 필요합니다.",
    contactTime: "브레이크타임 오후 3~5시",
  },
  {
    businessType: "양식",
    storeState: "신규 창업",
    storeName: "버거스테이션 광주상무점",
    openInDays: 38,
    mainMenu: "수제버거, 감자튀김, 밀크셰이크",
    address: road("61949", "광주 서구 상무중앙로 110", "광주 서구 치평동 1209", "광주", "서구"),
    addressDetail: "1층 104호",
    floor: { level: "지상", number: 1 },
    elevator: "있음",
    storeArea: "21",
    kitchenArea: "7",
    gas: "LNG (도시가스)",
    power: "삼상 380V",
    requirement: "패티 굽는 그리들, 튀김기, 테이블 냉장고 1500이 필요합니다. 오픈 키친입니다.",
    contactTime: "평일 오전",
  },
  {
    businessType: "단체급식",
    storeState: "리모델링",
    storeName: "새싹어린이집 조리실",
    openInDays: 15,
    mainMenu: "영유아 급식 (1일 60식)",
    address: road(
      "14066",
      "경기 안양시 동안구 평촌대로 223",
      "경기 안양시 동안구 호계동 1039",
      "경기",
      "안양시 동안구",
    ),
    addressDetail: "1층 조리실",
    floor: { level: "지상", number: 1 },
    elevator: "없음",
    storeArea: "40",
    kitchenArea: "6",
    gas: "LNG (도시가스)",
    power: "단상 220V",
    requirement:
      "위생 점검 전에 싱크대와 작업대를 스테인리스로 바꾸려고 합니다. 아이들이 있어 모서리 마감에 신경 써 주세요.",
    contactTime: "낮잠 시간 오후 1~3시",
  },
  {
    businessType: "뷔페",
    storeState: "신규 창업",
    storeName: "바다향 해산물뷔페 제주점",
    openInDays: 70,
    mainMenu: "해산물·초밥 뷔페",
    address: road(
      "63309",
      "제주 제주시 연북로 450",
      "제주 제주시 아라일동 2368",
      "제주특별자치도",
      "제주시",
    ),
    addressDetail: "2층",
    floor: { level: "지상", number: 2 },
    elevator: "있음",
    storeArea: "140",
    kitchenArea: "40",
    gas: "LPG",
    power: "삼상 380V",
    requirement:
      "초밥 코너용 스시 쇼케이스 3대, 제빙기 2대, 온장고 2대가 필요합니다. 섬 배송이라 운송비도 같이 알려 주세요.",
    contactTime: "평일 오후 2~6시",
  },
];

// 실행마다 쓸 가게 10곳 (지난 실행 수만큼 밀어서 고른다). 20곳을 한 바퀴 다 쓰면
// 같은 가게의 다음 지점(○○2호점)으로 이름을 바꿔, 실행이 쌓여도 같은 가게 이름이 겹치지 않게 한다
export function storesForRun(existingRequests: number): EstimateRequestSeed[] {
  const runIndex = Math.floor(existingRequests / 10);
  const start = (runIndex * 10) % STORES.length;
  const round = Math.floor((runIndex * 10) / STORES.length);
  return Array.from({ length: 10 }, (_, i) => {
    const seed = STORES[(start + i) % STORES.length];
    if (round === 0) return seed;
    const branch = `${round + 1}호점`;
    const storeName = seed.storeName.endsWith("점")
      ? seed.storeName.replace(/점$/, branch)
      : `${seed.storeName} ${branch}`;
    return { ...seed, storeName };
  });
}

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
