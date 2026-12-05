import type { EstimateDto } from "@/entities/estimate";

// 견적 완료 때 잡아 둔 재고품·중고품 ("스텐 작업대 1개 · 상부선반 2개"). 화면에서 고친 품목이 아니라 저장된 견적서 기준이다
export function reservedSummary(estimate: Pick<EstimateDto.AdminEstimate, "items"> | null) {
  return (estimate?.items ?? [])
    .filter((item) => item.itemType === "STOCK" || item.itemType === "USED")
    .map((item) => `${item.itemName} ${item.quantity}개`)
    .join(" · ");
}
