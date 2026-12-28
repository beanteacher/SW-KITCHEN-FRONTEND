import { toApiError } from "@/shared/api";

// 담기 실패를 화면 글로. staff 면 안내 창 "담기 불가"를 띄운다
export function cartAddError(error: unknown): { staff: true } | { staff: false; message: string } {
  const apiError = toApiError(error);
  if (apiError.code === "CART_STAFF_NOT_ALLOWED") return { staff: true };
  if (apiError.code === "CART_QTY_EXCEEDED") {
    // 서버는 "남은 수량 2" 또는 "99개까지 담을 수 있습니다" 를 준다
    const detail = apiError.fieldErrors[0]?.message ?? "";
    const left = /^남은 수량 (\d+)$/.exec(detail);
    return {
      staff: false,
      message: left ? `남은 수량 ${left[1]}개까지 담을 수 있습니다` : detail || apiError.message,
    };
  }
  return { staff: false, message: apiError.message };
}
