import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api";
import { toCheckoutError } from "./checkoutError";

describe("결제하기 실패를 화면으로", () => {
  it("재고 모자람은 보낸 옵션 번호와 남은 수량을 준다", () => {
    const error = new ApiError(409, "ORDER_STOCK_SHORT", "x", [
      { field: "optionIds[1]", message: "남은 수량 1" },
      { field: "optionIds[2]", message: "99개까지 주문할 수 있습니다" },
    ]);
    expect(toCheckoutError(error)).toEqual({
      kind: "short",
      lines: [
        { index: 1, note: "남은 수량 1개" },
        { index: 2, note: "99개까지 주문할 수 있습니다" },
      ],
    });
  });

  it("살 수 없게 된 상품은 '구매할 수 없음'", () => {
    const error = new ApiError(409, "ORDER_ITEM_UNAVAILABLE", "x", [
      { field: "optionIds[0]", message: "냉장고" },
    ]);
    expect(toCheckoutError(error)).toEqual({
      kind: "short",
      lines: [{ index: 0, note: "구매할 수 없음" }],
    });
  });

  it("결제 시간이 지나면 서버 문구로 결제 취소 창", () => {
    const error = new ApiError(
      409,
      "ORDER_PAYMENT_EXPIRED",
      "결제 시간이 지나 취소했습니다. 다시 주문해 주세요.",
    );
    expect(toCheckoutError(error)).toEqual({
      kind: "paymentCanceled",
      message: "결제 시간이 지나 취소했습니다. 다시 주문해 주세요.",
    });
  });

  it("포트원 조회가 늦으면 결제 확인 중 창", () => {
    expect(toCheckoutError(new ApiError(502, "PAYMENT_GATEWAY_ERROR", "x"))).toEqual({
      kind: "slow",
    });
  });
});

it.each([
  [new TypeError(), "other"],
  [new ApiError(500, "UNKNOWN", ""), "other"],
  [new ApiError(401, "UNKNOWN", ""), "other"],
  [new ApiError(400, "VALIDATION_ERROR", "", [{ field: "name", message: "x" }]), "fields"],
] as const)("확인 결과가 불명확할 때만 안내 창을 연다 (%s)", (error, kind) => {
  expect(toCheckoutError(error).kind).toBe(kind);
  expect(toCheckoutError(error, true).kind).toBe("slow");
});
it("결제 실패가 확실하면 확인 중으로 바꾸지 않는다", () => {
  const error = new ApiError(400, "PAYMENT_NOT_COMPLETED", "");
  expect(toCheckoutError(error, true)).toEqual(toCheckoutError(error));
});
