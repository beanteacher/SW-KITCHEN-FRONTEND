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
  items: Item[];
  cancelable: boolean;
  claimable: boolean;
}
