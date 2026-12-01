import { apiRequest, type PageResponse } from "@/shared/api";
import type { EstimateDto } from "../model/dto/estimateDto";

export * as EstimateApi from "./estimateApi";

// 고객 견적 문의. 최신 요청순
export const myList = ({ page, size }: EstimateDto.PageParams) =>
  apiRequest<PageResponse<EstimateDto.Summary>>("estimate", {
    searchParams: { ...(page ? { page } : {}), ...(size ? { size } : {}) },
  });

// 다른 고객의 견적이면 404
export const myDetail = (id: number) => apiRequest<EstimateDto.Detail>(`estimate/${id}`);

// 백오피스 탭 목록. 담당자에게는 서버가 자기가 맡은 견적만 준다. 빈 조건은 보내지 않는다
export const adminList = (params: EstimateDto.AdminSearchParams) =>
  apiRequest<PageResponse<EstimateDto.AdminSummary>>("admin/estimate", {
    searchParams: Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== ""),
    ),
  });

// 관리자만. 상태는 status=A&status=B 처럼 여러 번 붙인다
export const adminAll = ({ status, ...rest }: EstimateDto.AllSearchParams) => {
  const searchParams = new URLSearchParams();
  status?.forEach((item) => searchParams.append("status", item));
  Object.entries(rest).forEach(([key, value]) => {
    if (value !== undefined && value !== "") searchParams.set(key, String(value));
  });
  return apiRequest<PageResponse<EstimateDto.AdminSummary>>("admin/estimate/all", { searchParams });
};

// 관리자만. 담당자 배정·견적 완료 상태에서만 된다 (그 밖은 409 ESTIMATE_NOT_EDITABLE), 정지했거나 없는 직원은 404 STAFF_NOT_FOUND
export const changeStaff = (id: number, staffId: number) =>
  apiRequest<EstimateDto.AdminDetail>(`admin/estimate/${id}/staff`, {
    method: "patch",
    json: { staffId },
  });

// 그 제품 옵션을 잡아 둔 견적. 제품 저장이 재고 < 잡아 둔 수량으로 막힐 때 본다
export const reservations = (optionId: number) =>
  apiRequest<EstimateDto.Reservation[]>(`admin/product/option/${optionId}/reservation`);

// 아무도 맡지 않은 견적 요청 수 (왼쪽 메뉴 빨간 동그라미)
export const requestedCount = () => apiRequest<EstimateDto.Count>("admin/estimate/requested-count");

// 맡기 전에는 customerPhone 이 비어 있다
export const adminDetail = (id: number) =>
  apiRequest<EstimateDto.AdminDetail>(`admin/estimate/${id}`);

// 이미 누가 맡았으면 409 ESTIMATE_ALREADY_ASSIGNED, 고객이 취소했으면 409 ESTIMATE_NOT_EDITABLE
export const assign = (id: number) =>
  apiRequest<void>(`admin/estimate/${id}/assign`, { method: "post" });

// 처음 완료·다시 완료 모두 이것이다. 수량이 모자라면 409 ESTIMATE_STOCK_SHORT, 그 사이 누가 먼저 완료했으면 409 ESTIMATE_MODIFIED
// 실패하면 아무것도 저장되지 않는다
export const complete = (id: number, body: EstimateDto.CompleteBody) =>
  apiRequest<EstimateDto.AdminDetail>(`admin/estimate/${id}/estimate`, {
    method: "put",
    json: body,
  });

// 잡아 둔 재고품·중고품을 풀고 취소한다. 주문 완료·이미 취소면 409 ESTIMATE_NOT_EDITABLE
export const adminCancel = (id: number) =>
  apiRequest<EstimateDto.AdminDetail>(`admin/estimate/${id}/cancel`, { method: "post" });
