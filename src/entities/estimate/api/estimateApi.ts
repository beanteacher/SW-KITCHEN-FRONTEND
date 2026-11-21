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
