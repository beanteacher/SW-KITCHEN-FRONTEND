// 시나리오가 화면으로 넣는 매장 데이터. 업소용 주방 설비 쇼핑몰(주방뱅크)의 실제 제품 구성·가격대를 참고했고,
// 사진은 photo(그 쇼핑몰 제품 번호)의 페이지 사진을 pnpm e2e:photos 로 받아 쓴다. 돌릴 때마다 지우지 않고 쌓인다

export interface CategorySeed {
  name: string;
  abbr: string;
  children: { name: string; abbr: string }[];
}

export const CATEGORIES: CategorySeed[] = [
  {
    name: "냉장·냉동",
    abbr: "RF",
    children: [
      { name: "쇼케이스", abbr: "SC" },
      { name: "육수냉장고", abbr: "BR" },
      { name: "제빙기", abbr: "IM" },
      { name: "업소용 냉장고", abbr: "UR" },
      { name: "테이블 냉장고", abbr: "TB" },
      { name: "반찬 냉장고", abbr: "BC" },
      { name: "주류 냉장고", abbr: "BV" },
    ],
  },
  {
    name: "작업대·싱크대",
    abbr: "WK",
    children: [
      { name: "작업대", abbr: "WT" },
      { name: "싱크대", abbr: "SK" },
      { name: "선반", abbr: "SH" },
      { name: "세척기 싱크대", abbr: "DW" },
    ],
  },
  {
    name: "조리기기",
    abbr: "CK",
    children: [
      { name: "가스렌지", abbr: "GS" },
      { name: "인덕션", abbr: "IH" },
      { name: "온장고", abbr: "WM" },
      { name: "중화렌지", abbr: "CW" },
      { name: "튀김기", abbr: "FR" },
      { name: "밥솥", abbr: "RC" },
      { name: "찜기", abbr: "ST" },
    ],
  },
  {
    name: "식품기계",
    abbr: "FM",
    children: [
      { name: "반죽기", abbr: "MX" },
      { name: "슬라이서", abbr: "SL" },
      { name: "냉면기계", abbr: "NM" },
    ],
  },
  {
    name: "로스타",
    abbr: "RS",
    children: [
      { name: "가스 로스타", abbr: "GR" },
      { name: "숯불 로스타", abbr: "CH" },
    ],
  },
];

export type SalesType = "신제품" | "재고품" | "중고품";
export type Material = "스테인리스" | "알루미늄" | "철" | "플라스틱";

export interface OptionSeed {
  modelName?: string;
  size: [number, number, number];
  listPrice: number;
  discount?: { type: "%" | "원"; value: number };
  // 재고품·중고품만
  stock?: number;
}

export interface ProductSeed {
  // 사진을 받아 올 쇼핑몰 제품 번호 (e2e/assets/photos/<키>/main.jpg, detail-N.jpg)
  photo: number;
  // 상세 이미지로 올릴 사진 수
  detailImages?: number;
  name: string;
  category: [string, string];
  salesType: SalesType;
  manufacturer: string;
  origin: string;
  materials: Material[];
  specs: [string, string][];
  options: OptionSeed[];
  description?: string;
}

export const PRODUCTS = {
  worktable: {
    photo: 21807,
    detailImages: 2,
    name: "2단 작업대",
    category: ["작업대·싱크대", "작업대"],
    salesType: "신제품",
    manufacturer: "대성스텐",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [
      ["재질", "STS201 (상판 1.0t)"],
      ["하부 선반", "1단, 조절 발 포함"],
      ["배송", "착불 화물"],
    ],
    options: [
      { modelName: "DS-WT0960", size: [900, 600, 800], listPrice: 138000 },
      { modelName: "DS-WT1260", size: [1200, 600, 800], listPrice: 171000 },
      {
        modelName: "DS-WT1560",
        size: [1500, 600, 800],
        listPrice: 198000,
        discount: { type: "원", value: 8000 },
      },
    ],
    description:
      "식자재 손질과 기본 작업을 하는 평면 작업대입니다.\n상판 아래를 보강해 무거운 기물을 올려도 처지지 않습니다.\n수평 조절 발이 달려 있어 바닥이 고르지 않아도 흔들리지 않습니다.",
  },
  sink: {
    photo: 21897,
    detailImages: 1,
    name: "2조 좌날 싱크대",
    category: ["작업대·싱크대", "싱크대"],
    salesType: "신제품",
    manufacturer: "대성스텐",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [
      ["수조", "2조 (각 500×450×250)"],
      ["날개", "왼쪽"],
      ["배수", "40A 배수구 2개"],
    ],
    options: [{ modelName: "DS-SK1260L", size: [1200, 600, 800], listPrice: 226000 }],
    description:
      "수조 두 개와 왼쪽 날개가 있는 싱크대입니다.\n수전·배수 호스는 따로 구매해 주세요.",
  },
  gasRange: {
    photo: 47627,
    detailImages: 2,
    name: "가마솥 렌지 1.5~5통 겸용",
    category: ["조리기기", "가스렌지"],
    salesType: "재고품",
    manufacturer: "시그마",
    origin: "국산",
    materials: ["스테인리스", "철"],
    specs: [
      ["화력", "24,000kcal/h"],
      ["가스", "LNG·LPG 겸용"],
      ["화구", "1구 (주물 버너)"],
    ],
    options: [
      { modelName: "SGM-GR600", size: [600, 600, 450], listPrice: 1450000, stock: 0 },
      {
        modelName: "SGM-GR900",
        size: [900, 600, 450],
        listPrice: 1620000,
        discount: { type: "%", value: 10 },
        stock: 3,
      },
    ],
    description:
      "1.5통부터 5통까지 가마솥을 바꿔 올려 쓰는 국밥·육수용 렌지입니다.\n버너 아래 국물받이는 빼서 씻을 수 있습니다.",
  },
  icemaker: {
    photo: 39095,
    name: "눈꽃 제빙기",
    category: ["냉장·냉동", "제빙기"],
    salesType: "신제품",
    manufacturer: "라셀르",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [
      ["일 생산량", "60kg"],
      ["냉각 방식", "공랭식"],
      ["전원", "단상 220V"],
    ],
    options: [
      {
        modelName: "GR-625N1",
        size: [600, 700, 1100],
        listPrice: 4860000,
        discount: { type: "원", value: 810000 },
      },
    ],
    description:
      "빙수용 눈꽃 얼음을 바로 갈아 내는 제빙기입니다.\n물 필터는 6개월마다 바꿔 주세요.",
  },
  warmer: {
    photo: 54932,
    name: "45박스 온장고",
    category: ["조리기기", "온장고"],
    salesType: "재고품",
    manufacturer: "우성",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [
      ["온도", "30~85℃"],
      ["소비전력", "1.2kW"],
    ],
    options: [{ modelName: "LH-1045G", size: [1260, 800, 1900], listPrice: 2760000, stock: 2 }],
  },
  showcase: {
    photo: 42460,
    name: "고급형 스시 쇼케이스 냉장고",
    category: ["냉장·냉동", "쇼케이스"],
    salesType: "재고품",
    manufacturer: "유니크대성",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [
      ["용량", "44L"],
      ["온도", "2~8℃"],
      ["유리", "곡면 복층 유리"],
    ],
    options: [
      { modelName: "UDS-1500SC", size: [1500, 400, 320], listPrice: 1500000, stock: 4 },
      { modelName: "UDS-1800SC", size: [1800, 400, 320], listPrice: 1680000, stock: 2 },
    ],
    description:
      "초밥·회 재료를 손님 앞에 진열하는 카운터용 쇼케이스입니다.\n앞 유리는 위로 열어 닦을 수 있습니다.",
  },
  brothFridge: {
    photo: 38218,
    detailImages: 1,
    name: "육수냉장고 슬러시아 SL-30",
    category: ["냉장·냉동", "육수냉장고"],
    salesType: "재고품",
    manufacturer: "슬러시아",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [
      ["용량", "30L"],
      ["냉각 방식", "직냉식 교반"],
    ],
    options: [{ modelName: "SL-30", size: [400, 600, 800], listPrice: 1500000, stock: 3 }],
    description: "냉면 육수를 살얼음 상태로 유지하는 육수냉장고입니다.",
  },
  induction: {
    photo: 35530,
    name: "테이블 매립형 인덕션",
    category: ["조리기기", "인덕션"],
    salesType: "신제품",
    manufacturer: "키친아트",
    origin: "중국",
    materials: ["플라스틱"],
    specs: [
      ["소비전력", "3.5kW"],
      ["전원", "단상 220V"],
    ],
    options: [{ modelName: "KISB035-N", size: [400, 400, 120], listPrice: 605000 }],
  },
  usedTable: {
    photo: 61920,
    name: "중고 작업대 600 (하부 3면 파이프)",
    category: ["작업대·싱크대", "작업대"],
    salesType: "중고품",
    manufacturer: "대성스텐",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [["상태", "상판 생활 기스, 휨 없음"]],
    options: [{ size: [600, 600, 800], listPrice: 50000, stock: 0 }],
  },
  usedShelf: {
    photo: 61921,
    name: "중고 상부선반 1200 (각파이프)",
    category: ["작업대·싱크대", "선반"],
    salesType: "중고품",
    manufacturer: "대성스텐",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [["상태", "볼트 구멍 조금, 녹 없음"]],
    options: [{ size: [1200, 300, 400], listPrice: 80000, stock: 1 }],
  },
} satisfies Record<string, ProductSeed>;

export type ProductKey = keyof typeof PRODUCTS;
