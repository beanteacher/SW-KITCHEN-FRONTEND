import type { OrderDto } from "../model/dto/orderDto";

// 진행 단계 막대의 단계: 계좌 입금은 앞에 입금 대기, 택배이거나 배송 중을 거쳤으면 배송 완료 앞에 배송 중
// 아직 배송 방법을 모르면(배송 준비 완료 전) 배송 중은 넣지 않는다
export function orderStepStatuses(
  order: Pick<OrderDto.Detail, "paymentMethod" | "deliveryMethod" | "steps">,
): OrderDto.Status[] {
  const shipping =
    order.deliveryMethod === "PARCEL" || order.steps.some((step) => step.status === "SHIPPING");
  return [
    ...(order.paymentMethod === "VIRTUAL_ACCOUNT" ? (["AWAITING_DEPOSIT"] as const) : []),
    "PAID",
    "READY",
    ...(shipping ? (["SHIPPING"] as const) : []),
    "DELIVERED",
  ];
}

// 단계마다 들어간 일시 (그 상태가 처음 된 때)
export function stepTimes(order: Pick<OrderDto.Detail, "steps">, statuses: OrderDto.Status[]) {
  return statuses.map(
    (status) => order.steps.find((step) => step.status === status)?.createdAt ?? null,
  );
}
