import { describe, expect, it } from "vitest";
import { checkRejectReason } from "./rejectReason";

describe("반품·교환 거절 사유", () => {
  it("500자까지는 통과한다", () => {
    expect(checkRejectReason("사용 흔적이 있습니다")).toBeUndefined();
    expect(checkRejectReason("가".repeat(500))).toBeUndefined();
  });

  it("비었으면 막는다", () => {
    expect(checkRejectReason("  ")).toBe("거절 사유를 입력해 주세요.");
  });

  it("500자를 넘으면 막는다", () => {
    expect(checkRejectReason("가".repeat(501))).toBe("거절 사유는 500자 이하입니다.");
  });
});
