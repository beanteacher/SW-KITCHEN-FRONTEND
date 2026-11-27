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

// 아무도 맡지 않은 견적 요청 수 (왼쪽 메뉴 빨간 동그라미)
export const requestedCount = () => apiRequest<EstimateDto.Count>("admin/estimate/requested-count");

// 맡기 전에는 customerPhone 이 비어 있다
export const adminDetail = (id: number) =>
  apiRequest<EstimateDto.AdminDetail>(`admin/estimate/${id}`);

// 이미 누가 맡았으면 409 ESTIMATE_ALREADY_ASSIGNED, 고객이 취소했으면 409 ESTIMATE_NOT_EDITABLE
export const assign = (id: number) =>
  apiRequest<void>(`admin/estimate/${id}/assign`, { method: "post" });
