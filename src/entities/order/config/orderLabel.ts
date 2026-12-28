import type { OrderDto } from "../model/dto/orderDto";

export const STATUS_LABEL: Record<OrderDto.Status, string> = {
  PAYMENT_PENDING: "결제 중",
  EXPIRED: "결제 안 됨",
  AWAITING_DEPOSIT: "입금 대기",
  PAID: "결제 완료",
  READY: "배송 준비 완료",
  SHIPPING: "배송 중",
  DELIVERED: "배송 완료",
  CANCELED: "주문 취소",
};

// 진행 단계 막대 색: 고객이 할 일이 있음 주황, 우리가 할 차례 검정·파랑, 끝남 초록, 취소 회색
export const STATUS_COLOR: Record<OrderDto.Status, string> = {
  PAYMENT_PENDING: "#d97706",
  EXPIRED: "#9a9a9a",
  AWAITING_DEPOSIT: "#d97706",
  PAID: "#1a1b1f",
  READY: "#1a56c4",
  SHIPPING: "#1a56c4",
  DELIVERED: "#1e7b3c",
  CANCELED: "#9a9a9a",
};

export const ITEM_TYPE_LABEL: Record<OrderDto.ItemType, string> = {
  NEW: "신제품",
  STOCK: "재고품",
  USED: "중고품",
  CUSTOM: "주문제작",
};

export const CLAIM_TYPE_LABEL: Record<OrderDto.ClaimType, string> = {
  RETURN: "반품",
  EXCHANGE: "교환",
};

export const CLAIM_REASON_LABEL: Record<OrderDto.ClaimReason, string> = {
  CHANGE_OF_MIND: "단순 변심",
  DEFECT: "불량·파손",
  WRONG_ITEM: "오배송",
};

export const CLAIM_STATUS_LABEL: Record<OrderDto.ClaimStatus, string> = {
  REQUESTED: "신청",
  APPROVED: "승인",
  REJECTED: "거절",
};

export const PAYMENT_METHOD_LABEL: Record<OrderDto.PaymentMethod, string> = {
  CARD: "카드",
  VIRTUAL_ACCOUNT: "계좌 입금",
};

// 결제 수단 칸: 구매안전서비스로 낸 주문은 함께 적는다
export const paymentMethodLabel = (order: Pick<OrderDto.Detail, "paymentMethod" | "escrow">) =>
  PAYMENT_METHOD_LABEL[order.paymentMethod] + (order.escrow ? " (구매안전서비스)" : "");

export const DELIVERY_METHOD_LABEL: Record<OrderDto.DeliveryMethod, string> = {
  DIRECT: "직접 배달",
  PARCEL: "택배",
};

// 반품·교환 신청 도장 색: 신청 검정 · 승인 초록 · 거절 회색
export const CLAIM_STATUS_COLOR: Record<OrderDto.ClaimStatus, string> = {
  REQUESTED: "#1a1b1f",
  APPROVED: "#1e7b3c",
  REJECTED: "#9a9a9a",
};
