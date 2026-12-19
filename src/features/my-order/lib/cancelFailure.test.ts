import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api";
import { cancelFailure } from "./cancelFailure";

const error = (code: string, fieldErrors: { field: string; message: string }[] = []) =>
  new ApiError(409, code, "서버 문구", fieldErrors);

describe("주문 취소 실패 때 보일 것", () => {
  it.each(["ORDER_NOT_CANCELABLE", "ORDER_MODIFIED"])("%s 이면 취소 불가 창", (code) => {
    expect(cancelFailure(error(code))).toEqual({ kind: "blocked" });
  });

  it("환불 계좌가 없다고 하면 은행 칸에 문구를 단다", () => {
    expect(cancelFailure(error("REFUND_ACCOUNT_REQUIRED"))).toEqual({
      kind: "account",
      errors: { bankCode: "은행을 골라 주세요." },
    });
  });

  it("환불 계좌 칸 오류는 그 칸에 단다", () => {
    expect(
      cancelFailure(
        error("VALIDATION_ERROR", [
          { field: "refundAccount.accountNo", message: "계좌 번호를 입력해 주세요." },
        ]),
      ),
    ).toEqual({ kind: "account", errors: { accountNo: "계좌 번호를 입력해 주세요." } });
  });

  it("결제사 오류는 다시 시도하라는 문구, 나머지는 서버 문구", () => {
    expect(cancelFailure(error("PAYMENT_GATEWAY_ERROR"))).toEqual({
      kind: "message",
      message: "취소하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    });
    expect(cancelFailure(error("INTERNAL_ERROR"))).toEqual({
      kind: "message",
      message: "서버 문구",
    });
  });
});
