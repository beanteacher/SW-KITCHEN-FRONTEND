import { describe, expect, it } from "vitest";
import { formatStoreDay } from "@/shared/lib";
import { depositDueDate } from "./depositDue";

describe("계좌 입금 기한", () => {
  it("장바구니 주문은 주문한 날, 견적 주문은 7일째 되는 날", () => {
    expect(depositDueDate("2026-12-06", false)).toBe("2026-12-06");
    expect(depositDueDate("2026-12-06", true)).toBe("2026-12-12");
  });

  it("요일을 붙여 점으로 쓴다", () => {
    expect(formatStoreDay("2026-12-06")).toBe("2026.12.06(일)");
    expect(formatStoreDay("2026-12-12T23:59:59")).toBe("2026.12.12(토)");
  });
});
