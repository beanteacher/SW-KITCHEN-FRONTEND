import { apiRequest, type PageResponse } from "@/shared/api";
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

// 주문 내역. 최신 주문순
export const myList = ({ page, size }: { page?: number; size?: number }) =>
  apiRequest<PageResponse<OrderDto.Summary>>(BASE_URL, {
    searchParams: { ...(page ? { page } : {}), ...(size ? { size } : {}) },
  });

// 장바구니 주문·입금 대기·결제 완료만. 그 사이 바뀌었으면 409 ORDER_NOT_CANCELABLE·ORDER_MODIFIED
export const cancel = (orderId: number, form: OrderDto.CancelForm) =>
  apiRequest<OrderDto.Detail>(`${BASE_URL}/${orderId}/cancel`, { method: "post", json: form });

export const claim = (orderId: number, form: OrderDto.ClaimForm) =>
  apiRequest<OrderDto.Detail>(`${BASE_URL}/${orderId}/claim`, { method: "post", json: form });

// 그 주문의 품목을 주문 때 수량으로 장바구니에 담는다. 장바구니 주문만
export const recart = (orderId: number) =>
  apiRequest<OrderDto.Recart>(`${BASE_URL}/${orderId}/cart`, { method: "post" });
