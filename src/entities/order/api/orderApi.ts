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

// 배송 준비 완료 전이고 결제한 주문제작품이 없을 때만. 그 사이 바뀌었으면 409 ORDER_NOT_CANCELABLE·ORDER_MODIFIED
export const cancel = (orderId: number, form: OrderDto.CancelForm) =>
  apiRequest<OrderDto.Detail>(`${BASE_URL}/${orderId}/cancel`, { method: "post", json: form });

export const claim = (orderId: number, form: OrderDto.ClaimForm) =>
  apiRequest<OrderDto.Detail>(`${BASE_URL}/${orderId}/claim`, { method: "post", json: form });

// 그 주문의 품목을 주문 때 수량으로 장바구니에 담는다. 장바구니 주문만
export const recart = (orderId: number) =>
  apiRequest<OrderDto.Recart>(`${BASE_URL}/${orderId}/cart`, { method: "post" });

// ── 백오피스 ──

const ADMIN_URL = "admin/order";
const CLAIM_URL = "admin/order-claim";

// 빈 조건은 보내지 않는다
const query = (params: object) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
  );

// 주문 관리 탭 목록. 최신 주문순
export const adminList = (params: OrderDto.AdminSearchParams) =>
  apiRequest<PageResponse<OrderDto.AdminSummary>>(ADMIN_URL, { searchParams: query(params) });

// 메뉴·탭의 결제 완료(배송 준비할) 주문 수
export const paidCount = () => apiRequest<OrderDto.Count>(`${ADMIN_URL}/paid-count`);

export const adminDetail = (id: number) => apiRequest<OrderDto.AdminDetail>(`${ADMIN_URL}/${id}`);

// 상태 바꾸기는 version 을 보낸다. 그 사이 바뀌었으면 409 ORDER_MODIFIED·ORDER_STATUS_CHANGE_NOT_ALLOWED
export const ready = (id: number, form: OrderDto.ReadyForm) =>
  apiRequest<OrderDto.AdminDetail>(`${ADMIN_URL}/${id}/ready`, { method: "post", json: form });

export const tracking = (id: number, form: OrderDto.TrackingForm) =>
  apiRequest<OrderDto.AdminDetail>(`${ADMIN_URL}/${id}/tracking`, { method: "put", json: form });

export const deliver = (id: number, version: number) =>
  apiRequest<OrderDto.AdminDetail>(`${ADMIN_URL}/${id}/deliver`, {
    method: "post",
    json: { version },
  });

// 카드는 포트원 결제 취소(실패하면 502 PAYMENT_GATEWAY_ERROR), 계좌 입금은 환불 대기에 올라간다
export const staffCancel = (id: number, form: OrderDto.StaffCancelForm) =>
  apiRequest<OrderDto.AdminDetail>(`${ADMIN_URL}/${id}/cancel`, { method: "post", json: form });

// 환불 대기. 오래된 순
export const pendingRefunds = ({ page, size }: { page: number; size: number }) =>
  apiRequest<PageResponse<OrderDto.PendingRefund>>(`${ADMIN_URL}/refund`, {
    searchParams: { page, size },
  });

export const pendingRefundCount = () =>
  apiRequest<OrderDto.Count>(`${ADMIN_URL}/refund/pending-count`);

export const completeRefunds = (refundIds: number[]) =>
  apiRequest<OrderDto.RefundComplete>(`${ADMIN_URL}/refund/complete`, {
    method: "post",
    json: { refundIds },
  });

// 반품·교환 관리. 신청 탭은 오래된 신청순, 나머지는 최근 처리순
export const claimList = (params: { status: OrderDto.ClaimStatus; page: number; size: number }) =>
  apiRequest<PageResponse<OrderDto.AdminClaimSummary>>(CLAIM_URL, { searchParams: { ...params } });

export const claimRequestedCount = () => apiRequest<OrderDto.Count>(`${CLAIM_URL}/requested-count`);

export const claimDetail = (id: number) =>
  apiRequest<OrderDto.AdminClaimDetail>(`${CLAIM_URL}/${id}`);

// 반품·교환 상품이 도착한 날. 신청일부터 오늘까지만 받는다 (400 CLAIM_RECEIVED_ON_INVALID)
export const receiveClaim = (id: number, receivedOn: string) =>
  apiRequest<OrderDto.AdminClaimDetail>(`${CLAIM_URL}/${id}/received-on`, {
    method: "put",
    json: { receivedOn },
  });

// 먼저 처리됐으면 409 CLAIM_ALREADY_PROCESSED, 교환 수량이 모자라면 409 CLAIM_STOCK_SHORT
export const approveClaim = (id: number) =>
  apiRequest<OrderDto.AdminClaimDetail>(`${CLAIM_URL}/${id}/approve`, { method: "post" });

export const rejectClaim = (id: number, reason: string) =>
  apiRequest<OrderDto.AdminClaimDetail>(`${CLAIM_URL}/${id}/reject`, {
    method: "post",
    json: { reason },
  });
