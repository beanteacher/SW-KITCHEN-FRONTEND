// 시나리오가 화면으로 넣는 매장 데이터. 업소용 주방 설비 쇼핑몰의 실제 제품 구성·가격대를 참고했다
// 돌릴 때마다 지우지 않고 쌓인다. 분류는 이미 있으면 그대로 쓴다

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
      { name: "테이블 냉장고", abbr: "TB" },
      { name: "제빙기", abbr: "IM" },
    ],
  },
  {
    name: "작업대·싱크대",
    abbr: "WK",
    children: [
      { name: "작업대", abbr: "WT" },
      { name: "싱크대", abbr: "SK" },
      { name: "선반", abbr: "SH" },
    ],
  },
  {
    name: "조리기기",
    abbr: "CK",
    children: [
      { name: "그리들", abbr: "GR" },
      { name: "온장고", abbr: "WM" },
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
  // 화면 이미지 파일 이름 (e2e/assets)
  image: string;
  name: string;
  category: [string, string];
  salesType: SalesType;
  manufacturer: string;
  origin: string;
  materials: Material[];
  specs: [string, string][];
  options: OptionSeed[];
  detailImages?: string[];
  description?: string;
}

export const PRODUCTS = {
  worktable: {
    image: "worktable",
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
    image: "sink",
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
  griddle: {
    image: "griddle",
    name: "업소용 전기 그리들",
    category: ["조리기기", "그리들"],
    salesType: "재고품",
    manufacturer: "한성기기",
    origin: "국산",
    materials: ["스테인리스", "철"],
    specs: [
      ["소비전력", "6kW"],
      ["전원", "삼상 380V"],
      ["철판 두께", "12mm"],
    ],
    options: [
      { modelName: "HS-EG900", size: [900, 600, 300], listPrice: 890000, stock: 0 },
      {
        modelName: "HS-EG1200",
        size: [1200, 600, 300],
        listPrice: 1150000,
        discount: { type: "%", value: 10 },
        stock: 3,
      },
    ],
    detailImages: ["detail1", "detail2"],
    description:
      "두께 12mm 철판이라 열이 고르게 퍼져 계란·전·볶음밥을 한 번에 굽기 좋습니다.\n앞쪽 기름받이는 빼서 씻을 수 있습니다.",
  },
  icemaker: {
    image: "icemaker",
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
    image: "warmer",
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
  fridge: {
    image: "fridge",
    name: "간냉식 테이블 냉장고 1500",
    category: ["냉장·냉동", "테이블 냉장고"],
    salesType: "재고품",
    manufacturer: "그랜드우성",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [
      ["냉각 방식", "간냉식 (성에 없음)"],
      ["용량", "340L"],
      ["온도", "-2~5℃"],
    ],
    options: [
      { modelName: "CWSM-150RT", size: [1500, 700, 800], listPrice: 1290000, stock: 4 },
      { modelName: "CWSM-180RT", size: [1800, 700, 800], listPrice: 1480000, stock: 2 },
    ],
    description:
      "앞쪽 높이가 낮아 작업대로도 쓰는 테이블 냉장고입니다.\n문 안쪽 가스켓은 손으로 빼서 씻을 수 있습니다.",
  },
  shelf: {
    image: "shelf",
    name: "중고 2단 벽선반",
    category: ["작업대·싱크대", "선반"],
    salesType: "중고품",
    manufacturer: "대성스텐",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [["상태", "생활 기스 조금, 휨 없음"]],
    options: [{ size: [1400, 350, 600], listPrice: 70000, stock: 1 }],
  },
  usedTable: {
    image: "usedtable",
    name: "중고 2단 작업대 2100",
    category: ["작업대·싱크대", "작업대"],
    salesType: "중고품",
    manufacturer: "대성스텐",
    origin: "국산",
    materials: ["스테인리스"],
    specs: [["상태", "상판 긁힘 있음"]],
    options: [{ size: [2100, 600, 800], listPrice: 150000, stock: 0 }],
  },
} satisfies Record<string, ProductSeed>;

export type ProductKey = keyof typeof PRODUCTS;
