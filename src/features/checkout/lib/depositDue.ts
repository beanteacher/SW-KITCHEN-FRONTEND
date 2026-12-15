import { addDays } from "@/shared/lib";

// 계좌 입금 기한 날짜: 장바구니 주문은 주문한 날, 견적 주문은 주문한 날부터 7일째 되는 날 (서버 설정과 같다)
export function depositDueDate(todayIso: string, estimateOrder: boolean) {
  return estimateOrder ? addDays(todayIso, 6) : todayIso;
}
