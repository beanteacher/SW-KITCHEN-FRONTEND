import type { EstimateDto } from "@/entities/estimate";

// 잡아 둔 견적 패널 머리 설명. 결제 대기 주문이 잡고 있으면 그 줄을 더한다
export function reservationSummary({
  estimates,
  pendingOrderQty,
}: {
  estimates: Pick<EstimateDto.Reservation, "quantity">[];
  pendingOrderQty: number;
}) {
  const pending =
    pendingOrderQty > 0
      ? `결제 대기 주문이 ${pendingOrderQty}개를 잡고 있습니다 (카드는 10분, 계좌 입금은 그날 자정에 풀립니다)`
      : null;
  if (estimates.length === 0)
    return pending ?? "지금은 이 옵션을 잡아 둔 견적이 없습니다. 다시 저장해 주세요.";
  const total = estimates.reduce((sum, row) => sum + row.quantity, 0);
  const summary = `이 옵션은 견적 ${estimates.length}건에 ${total}개가 잡혀 있습니다. 견적에서 이 품목을 빼거나 수량을 줄여 다시 견적 완료하면 재고를 줄일 수 있습니다.`;
  return pending ? `${summary} ${pending}` : summary;
}
