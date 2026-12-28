import { refundAccountServerErrors, type RefundAccountErrors } from "@/entities/order";
import type { ApiError } from "@/shared/api";

export type CancelFailure =
  // 그 사이 배송 준비가 끝났거나 다른 곳에서 바뀜
  | { kind: "blocked" }
  | { kind: "account"; errors: RefundAccountErrors }
  | { kind: "message"; message: string };

// 주문 취소가 서버에서 막혔을 때 창에 무엇을 보일지
export function cancelFailure(error: ApiError): CancelFailure {
  if (error.code === "ORDER_NOT_CANCELABLE" || error.code === "ORDER_MODIFIED")
    return { kind: "blocked" };
  if (error.code === "REFUND_ACCOUNT_REQUIRED")
    return { kind: "account", errors: { bankCode: "은행을 골라 주세요." } };
  const fields = refundAccountServerErrors(error.fieldErrors);
  if (Object.keys(fields).length > 0) return { kind: "account", errors: fields };
  return {
    kind: "message",
    message:
      error.code === "PAYMENT_GATEWAY_ERROR"
        ? "취소하지 못했습니다. 잠시 뒤 다시 시도해 주세요."
        : error.message,
  };
}
