import { apiRequest } from "@/shared/api";
import type { EstimateDto } from "@/entities/estimate";

export * as EstimateCancelApi from "./estimateCancelApi";

// 주문 완료·이미 취소면 409 ESTIMATE_NOT_EDITABLE
export const cancel = (id: number) =>
  apiRequest<EstimateDto.Detail>(`estimate/${id}/cancel`, { method: "post" });
