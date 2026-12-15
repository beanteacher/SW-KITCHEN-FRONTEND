import { apiRequest } from "@/shared/api";
import type { OrderDto } from "../model/dto/orderDto";

export * as OrderApi from "./orderApi";

const BASE_URL = "order";

// 빈 문자열 배송 요청 사항은 보내지 않는다
const body = <T extends OrderDto.CheckoutBase>(form: T) => ({
  ...form,
  deliveryRequest: form.deliveryRequest.trim() || undefined,
});

// 장바구니 주문 [결제하기]. 품목 409 → 금액 409 → 재고 409 순으로 막는다
export const placeCart = (form: OrderDto.CartOrderForm) =>
  apiRequest<OrderDto.PaymentWindow>(`${BASE_URL}/cart`, { method: "post", json: body(form) });

// 견적 주문 [결제하기]. 그 사이 견적서가 바뀌었으면 409 ESTIMATE_MODIFIED
export const placeEstimate = (form: OrderDto.EstimateOrderForm) =>
  apiRequest<OrderDto.PaymentWindow>(`${BASE_URL}/estimate`, {
    method: "post",
    json: body(form),
  });

// 결제 창이 끝나면 부른다. 서버가 포트원에 결제를 조회해 판정한다
export const confirmPayment = (orderId: number) =>
  apiRequest<OrderDto.Detail>(`${BASE_URL}/${orderId}/payment`, { method: "post" });

export const detail = (orderId: number) => apiRequest<OrderDto.Detail>(`${BASE_URL}/${orderId}`);
