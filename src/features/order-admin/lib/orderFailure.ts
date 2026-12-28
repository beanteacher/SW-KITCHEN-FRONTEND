import { refundAccountServerErrors, type RefundAccountErrors } from "@/entities/order";
import type { ApiError } from "@/shared/api";

// 화면을 연 뒤 다른 사람이 상태를 바꿔 막힌 것 (창을 닫고 주문 상품 위에 안내)
const MODIFIED = ["ORDER_MODIFIED", "ORDER_STATUS_CHANGE_NOT_ALLOWED", "ORDER_NOT_CANCELABLE"];

export const MODIFIED_NOTICE =
  "이 화면을 연 뒤 다른 사람이 주문 상태를 바꿨습니다. 아무것도 바꾸지 않았습니다.";

export const isModified = (error: ApiError) => MODIFIED.includes(error.code);

// 결제사 호출이 실패함 (창은 닫지 않고 버튼 위에 안내)
export const isGatewayError = (error: ApiError) => error.code === "PAYMENT_GATEWAY_ERROR";

// 구매안전서비스 주문은 결제사에 배송을 등록하지 못하면 상태도 바뀌지 않는다
export const deliveryFailure = (error: ApiError) =>
  isGatewayError(error) ? "배송을 등록하지 못했습니다. 잠시 뒤 다시 시도해 주세요." : error.message;

// 운송장 번호: 숫자와 -, 30자 (서버 검사와 같다)
export function checkTracking(courier: string, trackingNo: string) {
  const errors: { courier?: string; trackingNo?: string } = {};
  if (!courier) errors.courier = "택배사를 골라 주세요.";
  if (!/^[0-9-]{1,30}$/.test(trackingNo.trim()))
    errors.trackingNo = "운송장 번호를 숫자로 입력해 주세요.";
  return errors;
}

// 직원 취소 사유: 꼭 쓰고 500자까지
export function checkCancelReason(reason: string) {
  if (!reason.trim()) return "취소 사유를 입력해 주세요.";
  if (reason.length > 500) return "취소 사유는 500자 이하입니다.";
  return undefined;
}

export type StaffCancelFailure =
  | { kind: "modified" }
  | { kind: "fields"; reason?: string; account: RefundAccountErrors }
  | { kind: "message"; message: string };

// 직원 취소가 서버에서 막혔을 때 창에 무엇을 보일지
export function staffCancelFailure(error: ApiError): StaffCancelFailure {
  if (isModified(error)) return { kind: "modified" };
  if (isGatewayError(error))
    return { kind: "message", message: "취소하지 못했습니다. 잠시 뒤 다시 시도해 주세요." };
  const reason = error.fieldErrors.find((field) => field.field === "reason")?.message;
  const account = refundAccountServerErrors(error.fieldErrors);
  if (reason || Object.keys(account).length > 0) return { kind: "fields", reason, account };
  return { kind: "message", message: error.message };
}
