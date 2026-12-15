import { addDays } from "@/shared/lib";

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

// 계좌 입금 기한 날짜: 장바구니 주문은 주문한 날, 견적 주문은 주문한 날부터 7일째 되는 날 (서버 설정과 같다)
export function depositDueDate(todayIso: string, estimateOrder: boolean) {
  return estimateOrder ? addDays(todayIso, 6) : todayIso;
}

// "2026-12-06" 또는 "2026-12-06T23:59:59" → "2026.12.06(일)"
export function formatDueDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const weekday = WEEKDAY[new Date(year, month - 1, day).getDay()];
  return `${year}.${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}(${weekday})`;
}
