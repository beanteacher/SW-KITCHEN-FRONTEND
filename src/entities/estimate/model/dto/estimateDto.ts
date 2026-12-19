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
  // 요청서 수정 때 남길 첨부를 돌려보내는 데 쓴다
  key: string;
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

// [견적 완료] 본문. basedOn 은 화면을 열 때 받은 견적서의 revisedAt(없으면 quotedAt, 견적서가 없으면 null) 그대로다
// 품목 줄 번호는 서버가 품명·규격순으로 매긴다
export interface CompleteBody {
  basedOn: string | null;
  storeArea: number;
  kitchenArea: number;
  gasType: GasType;
  powerType: PowerType | null;
  zipCode: string;
  address: string;
  addressDetail: string;
  deliveryDate: string | null;
  staffComment: string | null;
  items: ItemBody[];
}

// 이미 있던 품목은 id, 새 카탈로그 품목은 productOptionId, 새 주문제작품은 itemType CUSTOM 과 품명·규격·단가
// 카탈로그 품목의 품명·규격·단가는 서버가 채운다
export interface ItemBody {
  id?: number;
  productOptionId?: number;
  itemType?: "CUSTOM";
  itemName?: string;
  spec?: string;
  quantity: number;
  unitPrice?: number;
}

// 백오피스 탭 목록 (견적 요청·담당자 배정·견적 완료 …). 정렬을 보내지 않으면 서버가 탭마다 정한다
// QUOTED_* 는 견적일(처음 견적 완료한 시각) 순
export type AdminOrderBy =
  "CREATED_ASC" | "CREATED_DESC" | "OPEN_DATE_ASC" | "QUOTED_DESC" | "QUOTED_ASC";

export interface AdminSearchParams {
  status: Status;
  keyword?: string;
  // 시·군·구는 시·도와 함께만 보낸다 (같은 이름이 여러 시·도에 있다)
  regionSido?: string;
  regionSigungu?: string;
  orderBy?: AdminOrderBy;
  page?: number;
  size?: number;
}

// 관리자의 전체 견적. 상태는 여러 개(없으면 모두), 요청 기간은 요청일 기준이고 끝날도 넣는다 ("YYYY-MM-DD")
export interface AllSearchParams {
  status?: Status[];
  staffId?: number;
  from?: string;
  to?: string;
  keyword?: string;
  regionSido?: string;
  regionSigungu?: string;
  orderBy?: AdminOrderBy;
  page?: number;
  size?: number;
}

// 백오피스 목록 한 줄. 견적서가 없으면 견적일·수정일·합계가 비어 있다
export interface AdminSummary {
  id: number;
  status: Status;
  customerName: string;
  storeName: string | null;
  businessType: BusinessType;
  regionSido: string;
  regionSigungu: string | null;
  storeState: StoreState;
  storeArea: number;
  kitchenArea: number;
  openDate: string | null;
  createdAt: string;
  staffName: string | null;
  quotedAt: string | null;
  revisedAt: string | null;
  totalAmount: number | null;
}

// 제품 옵션을 잡아 둔 견적 한 줄. 남의 견적(editable false)은 가게 이름·지역·요청일이 없다
export interface Reservation {
  estimateRequestId: number;
  staffName: string;
  quantity: number;
  // 내가 맡았거나 관리자면 견적서를 고치러 갈 수 있다
  editable: boolean;
  // 내가 맡은 견적
  mine: boolean;
  storeName: string | null;
  regionSido: string | null;
  regionSigungu: string | null;
  createdAt: string | null;
}

// 잡아 둔 견적 패널 응답. pendingOrderQty 는 결제 대기 중인 장바구니 주문이 잡아 둔 수량 합
export interface Reservations {
  estimates: Reservation[];
  pendingOrderQty: number;
}

export interface Count {
  count: number;
}

// 고객 견적 문의 목록 한 줄. 견적 수정일은 견적서를 다시 완료했을 때만 있다
export interface Summary {
  id: number;
  storeName: string | null;
  customerName: string;
  businessType: BusinessType;
  regionSido: string;
  regionSigungu: string | null;
  status: Status;
  createdAt: string;
  revisedAt: string | null;
}

// 고객 견적 상세. 견적서는 견적 완료 뒤에만 있다
export interface Detail {
  id: number;
  status: Status;
  version: number;
  createdAt: string;
  // 진행 단계마다 들어간 일시. 견적 완료 일시는 estimate.quotedAt
  assignedAt: string | null;
  canceledAt: string | null;
  // 가게 이름이 없을 때 견적서 "○○ 귀하"에 쓴다
  customerName: string;
  staffName: string | null;
  // 견적서 아래 "담당자 이름 · 연락처". 없으면 이름만
  staffPhone: string | null;
  request: Sheet;
  estimate: Estimate | null;
  // 이 견적의 입금 대기·결제 완료 주문. 없으면 null 이고 견적 완료면 [결제하기]를 보인다
  orderId: number | null;
}

// 고객용 견적서. 상품 코드·옵션 번호는 없다
export interface Estimate {
  storeArea: number;
  kitchenArea: number;
  gasType: GasType;
  powerType: PowerType | null;
  address: string;
  addressDetail: string;
  deliveryDate: string | null;
  staffComment: string | null;
  staffName: string | null;
  totalAmount: number;
  quotedAt: string;
  revisedAt: string | null;
  hasCustomItem: boolean;
  items: Item[];
}

export interface Item {
  lineNo: number;
  itemType: ItemType;
  itemName: string;
  spec: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface PageParams {
  page?: number;
  size?: number;
}

// 요청·요청서 수정 본문 (요청은 customAgreement, 수정은 version 을 더한다). 첨부는 먼저 올려 받은 키
export interface SaveBody {
  businessType: BusinessType;
  storeState: StoreState;
  storeName: string | null;
  openDate: string | null;
  mainMenu: string | null;
  zipCode: string;
  address: string;
  addressDetail: string;
  regionSido: string;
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
  files: { key: string; originalName: string }[];
}
