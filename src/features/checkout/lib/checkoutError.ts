import { toApiError } from "@/shared/api";

// [결제하기]·결제 확인이 실패했을 때 무엇을 띄울지
export type CheckoutError =
  // 칸 오류 (서버가 칸을 알려 줌)
  | { kind: "fields" }
  // 안내 창 "주문 불가": 막힌 줄 (몇 번째로 보낸 옵션인지 + 회색 글)
  | { kind: "short"; lines: { index: number; note: string }[] }
  | { kind: "priceChanged" }
  | { kind: "estimateChanged" }
  // 결제 버튼 위 빨간 글씨
  | { kind: "notCompleted" }
  // 안내 창 "결제 취소": 서버 문구
  | { kind: "paymentCanceled"; message: string }
  // 안내 창 "결제 확인 중"
  | { kind: "slow" }
  // 그 밖: 결제 버튼 위 빨간 글씨로 서버 문구
  | { kind: "other"; message: string };

const OPTION_FIELD = /^optionIds\[(\d+)\]$/;

export function toCheckoutError(error: unknown, confirming = false): CheckoutError {
  const result = classifyError(error);
  if (confirming && (result.kind === "other" || result.kind === "fields")) return { kind: "slow" };
  return result;
}

function classifyError(error: unknown): CheckoutError {
  const apiError = toApiError(error);
  switch (apiError.code) {
    case "VALIDATION_ERROR":
      return apiError.fieldErrors.length > 0
        ? { kind: "fields" }
        : { kind: "other", message: apiError.message };
    case "ORDER_STOCK_SHORT":
    case "ORDER_ITEM_UNAVAILABLE":
      return {
        kind: "short",
        lines: apiError.fieldErrors.flatMap(({ field, message }) => {
          const index = OPTION_FIELD.exec(field)?.[1];
          if (index === undefined) return [];
          // 재고 모자람은 "남은 수량 2" / "99개까지 주문할 수 있습니다", 살 수 없음은 품명이 온다
          const note =
            apiError.code === "ORDER_ITEM_UNAVAILABLE"
              ? "구매할 수 없음"
              : message.replace(/^남은 수량 (\d+)$/, "남은 수량 $1개");
          return [{ index: Number(index), note }];
        }),
      };
    case "ORDER_AMOUNT_CHANGED":
    case "ORDER_CART_EMPTY":
      return { kind: "priceChanged" };
    case "ESTIMATE_MODIFIED":
    case "ESTIMATE_NOT_PAYABLE":
      return { kind: "estimateChanged" };
    case "PAYMENT_NOT_COMPLETED":
      return { kind: "notCompleted" };
    case "PAYMENT_AMOUNT_MISMATCH":
    case "ORDER_PAYMENT_EXPIRED":
      return { kind: "paymentCanceled", message: apiError.message };
    case "PAYMENT_GATEWAY_ERROR":
      return { kind: "slow" };
    default:
      return { kind: "other", message: apiError.message };
  }
}
