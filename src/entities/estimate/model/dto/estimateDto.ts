export * as EstimateDto from "./estimateDto";

// 견적 요청 → 담당자 배정 → 견적 완료 → 주문 완료, 어느 때나 취소
export type Status = "REQUESTED" | "ASSIGNED" | "QUOTED" | "ORDERED" | "CANCELED";

// 코드는 서버 enum 과 같다. 한글 이름은 config/estimateLabel.ts
export type BusinessType =
  | "KOREAN"
  | "CHINESE"
  | "JAPANESE"
  | "WESTERN"
  | "SNACK"
  | "CAFE_BAKERY"
  | "CHICKEN_PUB"
  | "BBQ"
  | "BUFFET"
  | "CATERING";
export type StoreState = "NEW" | "OPERATING";
export type GasType = "LNG" | "LPG" | "UNKNOWN";
export type PowerType = "SINGLE" | "THREE" | "UNKNOWN";
export type ItemType = "NEW" | "STOCK" | "USED" | "CUSTOM";

// 일시는 서버가 +09:00 을 붙여 준다 (예: 2026-11-20T15:00:00+09:00)
export interface File {
  id: number;
  originalName: string;
  sizeBytes: number;
}

// 고객이 보낸 요청서. 층은 엘리베이터 버튼 글자 그대로 (B1, 1, 2 …)
export interface Sheet {
  businessType: BusinessType;
  storeState: StoreState;
  storeName: string | null;
  openDate: string | null;
  mainMenu: string | null;
  zipCode: string;
  address: string;
  addressDetail: string;
  regionSido: string;
  // 세종특별자치시처럼 시·군·구가 없는 곳은 비어 있다
  regionSigungu: string | null;
  floor: string;
  hasElevator: boolean;
  needsDemolition: boolean | null;
  storeArea: number;
  kitchenArea: number;
  gasType: GasType;
  powerType: PowerType | null;
  requirement: string;
  contactTime: string | null;
  customAgreedAt: string;
  files: File[];
}

// 백오피스 견적서 작성 화면. 휴대폰 번호는 누가 맡은 뒤에만 온다
export interface AdminDetail {
  id: number;
  status: Status;
  version: number;
  createdAt: string;
  customerName: string;
  customerPhone: string | null;
  staffId: number | null;
  staffName: string | null;
  request: Sheet;
  estimate: AdminEstimate | null;
}

export interface AdminEstimate {
  storeArea: number;
  kitchenArea: number;
  gasType: GasType;
  powerType: PowerType | null;
  zipCode: string;
  address: string;
  addressDetail: string;
  deliveryDate: string | null;
  staffComment: string | null;
  totalAmount: number;
  quotedAt: string;
  revisedAt: string | null;
  items: AdminItem[];
}

// unitPrice 는 넣을 때 고정한 단가, salePrice·visibleQty 는 지금 카탈로그 값 (주문제작품은 비어 있다)
export interface AdminItem {
  id: number;
  lineNo: number;
  itemType: ItemType;
  productOptionId: number | null;
  productCode: string | null;
  itemName: string;
  spec: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  salePrice: number | null;
  visibleQty: number | null;
}
