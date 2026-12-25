export * as OrderDto from "./orderDto";

export type PaymentMethod = "CARD" | "VIRTUAL_ACCOUNT";

export type Status =
  | "PAYMENT_PENDING"
  | "EXPIRED"
  | "AWAITING_DEPOSIT"
  | "PAID"
  | "READY"
  | "SHIPPING"
  | "DELIVERED"
  | "CANCELED";

export type ItemType = "NEW" | "STOCK" | "USED" | "CUSTOM";

// "배송지 목록에 저장"을 체크했을 때만 보낸다
export interface SaveAddress {
  label: string;
  asDefault: boolean;
}

// 주문서의 받는 사람·배송지·결제 수단 (장바구니 주문·견적 주문 같음)
export interface CheckoutBase {
  paymentMethod: PaymentMethod;
  recipientName: string;
  recipientPhone: string;
  zipCode: string;
  address: string;
  addressDetail: string;
  deliveryRequest: string;
  // 구매안전서비스(에스크로). 계좌 입금일 때만 보낸다
  escrow?: boolean;
  saveAddress?: SaveAddress;
}

export interface CartOrderForm extends CheckoutBase {
  optionIds: number[];
  // 화면이 보여 준 합계. 지금 판매가 합계와 다르면 409 ORDER_AMOUNT_CHANGED
  expectedAmount: number;
}

export interface EstimateOrderForm extends CheckoutBase {
  estimateRequestId: number;
  // 화면이 본 견적서의 마지막 완료 시각 (revisedAt, 없으면 quotedAt)
  basedOn: string;
  // 견적서에 주문제작품이 있으면 true 여야 한다. 아니면 400 CUSTOM_AGREEMENT_REQUIRED
  customAgreed: boolean;
}

// 결제 창을 열 값. 금액은 서버가 계산한 것
export interface PaymentWindow {
  orderId: number;
  paymentId: string;
  orderName: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  payDueAt: string;
  // 계좌 입금이면 입금 기한 (장바구니 주문은 그날 자정, 견적 주문은 7일째 자정)
  virtualAccountDueAt: string | null;
  customer: { name: string; phone: string };
  escrow: boolean;
  // amount 는 수량을 곱하기 전 단가. 구매안전서비스 결제 창에 넘긴다
  products: { id: string; name: string; amount: number; quantity: number }[];
}

export interface VirtualAccount {
  bankName: string;
  accountNo: string;
  holder: string;
  // 입금 대기일 때만
  dueAt: string | null;
}

export interface Item {
  id: number;
  lineNo: number;
  itemType: ItemType;
  itemName: string;
  spec: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  returnedQty: number;
  claimableQty: number;
  // 단순 변심으로 신청할 수 있는지 (배송 완료일로부터 7일 이내, 주문제작품 제외)
  changeOfMindAllowed: boolean;
}

export type ClaimType = "RETURN" | "EXCHANGE";
export type ClaimReason = "CHANGE_OF_MIND" | "DEFECT" | "WRONG_ITEM";
export type ClaimStatus = "REQUESTED" | "APPROVED" | "REJECTED";

// 견적 주문의 이름 재료 (견적 화면과 같은 함수로 이름을 만든다)
export interface EstimateName {
  storeName: string | null;
  customerName: string;
  regionSido: string;
  regionSigungu: string | null;
  createdAt: string;
}

export interface Claim {
  id: number;
  claimType: ClaimType;
  reasonType: ClaimReason;
  status: ClaimStatus;
  rejectReason: string | null;
  createdAt: string;
  items: { orderItemId: number; quantity: number }[];
}

export interface Refund {
  amount: number;
  // PENDING 은 계좌 입금 환불을 직원이 아직 이체하지 않음
  status: "PENDING" | "DONE";
  createdAt: string;
  completedAt: string | null;
}

// 진행 단계 막대: 그 상태가 된 일시 (일어난 순서)
export interface Step {
  status: Status;
  createdAt: string;
}

// 주문 내역 한 줄
export interface Summary {
  id: number;
  orderNo: string;
  createdAt: string;
  representativeItemName: string;
  representativeImageUrl: string | null;
  itemCount: number;
  totalAmount: number;
  status: Status;
  orderType: "CART" | "ESTIMATE";
  estimateName: EstimateName | null;
  courier: string | null;
  trackingNo: string | null;
  cancelable: boolean;
  claimable: boolean;
}

// [장바구니 담기] 결과. 줄인 품목은 added 에도 담은 수량으로 있다
export interface Recart {
  added: { orderItemId: number; spec: string | null; itemName: string; quantity: number }[];
  skipped: {
    orderItemId: number;
    spec: string | null;
    itemName: string;
    reason: "UNAVAILABLE" | "QTY_REDUCED";
  }[];
}

export interface RefundAccount {
  bankCode: string;
  accountNo: string;
  holder: string;
}

export interface CancelForm {
  version: number;
  refundAccount?: RefundAccount;
}

export interface ClaimForm {
  claimType: ClaimType;
  reasonType: ClaimReason;
  reasonDetail: string;
  noticeAgreed: boolean;
  items: { orderItemId: number; quantity: number }[];
  refundAccount?: RefundAccount;
}

// 주문 상세 (고객). 버튼은 cancelable·claimable 로 정한다
export interface Detail {
  id: number;
  orderNo: string;
  status: Status;
  version: number;
  createdAt: string;
  paidAt: string | null;
  orderType: "CART" | "ESTIMATE";
  estimateRequestId: number | null;
  estimateName: EstimateName | null;
  paymentMethod: PaymentMethod;
  escrow: boolean;
  totalAmount: number;
  refundedAmount: number;
  virtualAccount: VirtualAccount | null;
  recipientName: string;
  recipientPhone: string;
  zipCode: string;
  address: string;
  addressDetail: string;
  deliveryRequest: string | null;
  deliveryMethod: "DIRECT" | "PARCEL" | null;
  courier: string | null;
  trackingNo: string | null;
  deliveredAt: string | null;
  canceledAt: string | null;
  // 직원 취소 사유. 고객 취소는 "고객 주문 취소"
  cancelReason: string | null;
  items: Item[];
  claims: Claim[];
  refunds: Refund[];
  steps: Step[];
  cancelable: boolean;
  claimable: boolean;
}

// ── 백오피스 ──

export type DeliveryMethod = "DIRECT" | "PARCEL";

// 주문 관리 탭의 주문 상태 (결제 중·결제 안 됨은 직원에게 보이지 않는다)
export type AdminStatus = Exclude<Status, "PAYMENT_PENDING" | "EXPIRED">;

export interface AdminSearchParams {
  status: AdminStatus;
  keyword?: string;
  from?: string;
  to?: string;
  page: number;
  size: number;
}

// 주문 관리 한 줄
export interface AdminSummary {
  id: number;
  orderNo: string;
  createdAt: string;
  ordererName: string;
  representativeItemName: string;
  itemCount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  orderType: "CART" | "ESTIMATE";
  estimateName: EstimateName | null;
  estimateStaffName: string | null;
}

export interface Count {
  count: number;
}

// 주문 상세 다음 상태 버튼. 화면은 규칙을 따로 계산하지 않는다
export type Action = "READY" | "TRACKING" | "DELIVER" | "CANCEL";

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
  returnedQty: number;
}

// 환불 한 줄. 계좌는 계좌 이체 환불 대기일 때만 온다
export interface AdminRefund {
  id: number;
  amount: number;
  // ESCROW 는 포트원이 고객 계좌로 돌려준다 (직원 이체 없음)
  method: "CARD" | "TRANSFER" | "ESCROW";
  status: "PENDING" | "DONE";
  bankName: string | null;
  accountNo: string | null;
  holder: string | null;
  createdAt: string;
  completedAt: string | null;
}

// 상태 기록. 고객·결제·자동 처리는 changedByName 이 없다
export interface History {
  status: Status;
  changedByName: string | null;
  createdAt: string;
}

export interface AdminDetail {
  id: number;
  orderNo: string;
  status: Status;
  version: number;
  createdAt: string;
  paidAt: string | null;
  orderType: "CART" | "ESTIMATE";
  estimateRequestId: number | null;
  estimateName: EstimateName | null;
  estimateStaffName: string | null;
  ordererName: string;
  ordererPhone: string;
  // 고객이 주문제작품의 취소·반품 제한에 동의한 때
  customAgreedAt: string | null;
  paymentMethod: PaymentMethod;
  escrow: boolean;
  totalAmount: number;
  refundedAmount: number;
  virtualAccount: VirtualAccount | null;
  recipientName: string;
  recipientPhone: string;
  zipCode: string;
  address: string;
  addressDetail: string;
  deliveryRequest: string | null;
  deliveryMethod: DeliveryMethod | null;
  courier: string | null;
  trackingNo: string | null;
  deliveredAt: string | null;
  canceledAt: string | null;
  canceledByName: string | null;
  cancelReason: string | null;
  items: AdminItem[];
  claims: Claim[];
  refunds: AdminRefund[];
  history: History[];
  actions: Action[];
}

export interface ReadyForm {
  version: number;
  deliveryMethod: DeliveryMethod;
}

export interface TrackingForm {
  version: number;
  courier: string;
  trackingNo: string;
}

export interface StaffCancelForm {
  version: number;
  reason: string;
  refundAccount?: RefundAccount;
}

// [환불 대기] 한 줄. 이체 메모는 주문 번호다
export interface PendingRefund {
  id: number;
  orderId: number;
  orderNo: string;
  ordererName: string;
  kind: "CANCEL" | "RETURN";
  amount: number;
  bankCode: string;
  bankName: string;
  accountNo: string;
  holder: string;
  createdAt: string;
  // 이날까지 환불해야 한다 (3영업일)
  dueOn: string;
}

// 그 사이 다른 직원이 먼저 끝낸 줄은 skipped 에 온다
export interface RefundComplete {
  completed: number;
  skipped: number[];
}

export interface AdminClaimSummary {
  id: number;
  orderId: number;
  orderNo: string;
  createdAt: string;
  ordererName: string;
  items: { itemName: string; spec: string; quantity: number }[];
  claimType: ClaimType;
  reasonType: ClaimReason;
  receivedOn: string | null;
  // 도착일을 넣은 반품만. 이날까지 환불해야 한다
  refundDueOn: string | null;
  processedAt: string | null;
}

// refundAmount 는 반품일 때만, visibleQty 는 교환이고 재고품·중고품일 때만
export interface AdminClaimItem {
  orderItemId: number;
  itemType: ItemType;
  itemName: string;
  productCode: string | null;
  spec: string;
  quantity: number;
  unitPrice: number;
  refundAmount: number | null;
  visibleQty: number | null;
}

// 환불 계좌는 있는지만 온다 (번호는 오지 않는다)
export interface AdminClaimDetail {
  id: number;
  status: ClaimStatus;
  claimType: ClaimType;
  reasonType: ClaimReason;
  reasonDetail: string | null;
  hasRefundAccount: boolean;
  createdAt: string;
  receivedOn: string | null;
  refundDueOn: string | null;
  processedAt: string | null;
  processedByName: string | null;
  rejectReason: string | null;
  orderId: number;
  orderNo: string;
  paymentMethod: PaymentMethod;
  escrow: boolean;
  ordererName: string;
  ordererPhone: string;
  deliveryMethod: DeliveryMethod | null;
  deliveredAt: string | null;
  zipCode: string;
  address: string;
  addressDetail: string;
  items: AdminClaimItem[];
  refundAmount: number;
}
