import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api";
import { cartAddError } from "./cartAddError";

const qtyError = (message: string) =>
  new ApiError(409, "CART_QTY_EXCEEDED", "담을 수 있는 수량을 넘었습니다.", [
    { field: "quantity", message },
  ]);

describe("담기 실패 문구", () => {
  it("남은 수량을 넘으면 몇 개까지 담을 수 있는지 쓴다", () => {
    expect(cartAddError(qtyError("남은 수량 2"))).toEqual({
      staff: false,
      message: "남은 수량 2개까지 담을 수 있습니다",
    });
  });

  it("신제품 99개를 넘으면 서버 문구 그대로", () => {
    expect(cartAddError(qtyError("99개까지 담을 수 있습니다"))).toEqual({
      staff: false,
      message: "99개까지 담을 수 있습니다",
    });
  });

  it("담당자·관리자 계정이면 안내 창으로 보낸다", () => {
    expect(cartAddError(new ApiError(403, "CART_STAFF_NOT_ALLOWED", "x"))).toEqual({ staff: true });
  });
});
