import type { EstimateDto } from "@/entities/estimate";

// 잡아 둔 견적 패널 머리 설명
export function reservationSummary(rows: Pick<EstimateDto.Reservation, "quantity">[]) {
  if (rows.length === 0) return "지금은 이 옵션을 잡아 둔 견적이 없습니다. 다시 저장해 주세요.";
  const total = rows.reduce((sum, row) => sum + row.quantity, 0);
  return `이 옵션은 견적 ${rows.length}건에 ${total}개가 잡혀 있습니다. 견적에서 이 품목을 빼거나 수량을 줄여 다시 견적 완료하면 재고를 줄일 수 있습니다.`;
}
