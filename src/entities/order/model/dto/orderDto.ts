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
  added: { itemName: string; quantity: number }[];
  skipped: { itemName: string; reason: "UNAVAILABLE" | "QTY_REDUCED" }[];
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
