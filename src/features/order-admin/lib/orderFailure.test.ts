import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api";
import {
  checkCancelReason,
  checkTracking,
  deliveryFailure,
  isGatewayError,
  isModified,
  staffCancelFailure,
} from "./orderFailure";

describe("주문 상태 바꾸기 실패", () => {
  it("다른 사람이 먼저 바꾼 409 는 화면 안내로 보인다", () => {
    expect(isModified(new ApiError(409, "ORDER_MODIFIED", ""))).toBe(true);
    expect(isModified(new ApiError(409, "ORDER_STATUS_CHANGE_NOT_ALLOWED", ""))).toBe(true);
    expect(isModified(new ApiError(409, "ORDER_NOT_CANCELABLE", ""))).toBe(true);
    expect(isModified(new ApiError(400, "VALIDATION_ERROR", ""))).toBe(false);
  });

  it("결제사 실패만 환불 실패로 본다", () => {
    expect(isGatewayError(new ApiError(502, "PAYMENT_GATEWAY_ERROR", ""))).toBe(true);
    expect(isGatewayError(new ApiError(409, "ORDER_MODIFIED", ""))).toBe(false);
  });
});

describe("배송 등록 실패", () => {
  it("결제사 실패는 배송 등록 문구로, 나머지는 서버 문구 그대로 보인다", () => {
    expect(deliveryFailure(new ApiError(502, "PAYMENT_GATEWAY_ERROR", "x"))).toBe(
      "배송을 등록하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    );
    expect(deliveryFailure(new ApiError(400, "VALIDATION_ERROR", "입력 오류"))).toBe("입력 오류");
  });
});

describe("운송장 칸", () => {
  it("택배사와 숫자·- 30자 운송장 번호면 통과", () => {
    expect(checkTracking("CJ대한통운", "6849-1234-5678")).toEqual({});
    expect(checkTracking("CJ대한통운", "1".repeat(30))).toEqual({});
  });

  it("빈 칸·글자·31자는 막는다", () => {
    expect(checkTracking("", "")).toEqual({
      courier: "택배사를 골라 주세요.",
      trackingNo: "운송장 번호를 숫자로 입력해 주세요.",
    });
    expect(checkTracking("롯데택배", "ABC123").trackingNo).toBe(
      "운송장 번호를 숫자로 입력해 주세요.",
    );
    expect(checkTracking("롯데택배", "1".repeat(31)).trackingNo).toBe(
      "운송장 번호를 숫자로 입력해 주세요.",
    );
  });
});

describe("취소 사유", () => {
  it("비었거나 500자를 넘으면 막는다", () => {
    expect(checkCancelReason("  ")).toBe("취소 사유를 입력해 주세요.");
    expect(checkCancelReason("가".repeat(501))).toBe("취소 사유는 500자 이하입니다.");
    expect(checkCancelReason("제조사 품절")).toBeUndefined();
    expect(checkCancelReason("가".repeat(500))).toBeUndefined();
  });
});

describe("직원 취소 실패 때 보일 것", () => {
  const error = (code: string, fieldErrors: { field: string; message: string }[] = []) =>
    new ApiError(409, code, "서버 문구", fieldErrors);

  it("다른 사람이 먼저 바꿨으면 창을 닫고 안내", () => {
    expect(staffCancelFailure(error("ORDER_MODIFIED"))).toEqual({ kind: "modified" });
  });

  it("결제사 오류는 다시 시도하라는 문구", () => {
    expect(staffCancelFailure(error("PAYMENT_GATEWAY_ERROR"))).toEqual({
      kind: "message",
      message: "취소하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    });
  });

  it("취소 사유·환불 계좌 칸 오류는 그 칸에 단다", () => {
    expect(
      staffCancelFailure(
        error("VALIDATION_ERROR", [
          { field: "reason", message: "취소 사유는 500자 이하입니다." },
          { field: "refundAccount.holder", message: "예금주를 입력해 주세요." },
        ]),
      ),
    ).toEqual({
      kind: "fields",
      reason: "취소 사유는 500자 이하입니다.",
      account: { holder: "예금주를 입력해 주세요." },
    });
  });

  it("나머지는 서버 문구", () => {
    expect(staffCancelFailure(error("INTERNAL_ERROR"))).toEqual({
      kind: "message",
      message: "서버 문구",
    });
  });
});
