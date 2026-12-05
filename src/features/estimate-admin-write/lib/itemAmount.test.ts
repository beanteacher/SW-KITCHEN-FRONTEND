import { describe, expect, it } from "vitest";
import { lineAmount, totalAmount } from "./itemAmount";

describe("품목 금액", () => {
  it("수량 × 단가를 더해 합계를 낸다", () => {
    expect(lineAmount({ quantity: "2", unitPrice: "90000" })).toBe(180000);
    expect(
      totalAmount([
        { quantity: "1", unitPrice: "1200000" },
        { quantity: "2", unitPrice: "90000" },
      ]),
    ).toBe(1380000);
  });

  it("비어 있거나 숫자가 아닌 칸은 0 으로 본다", () => {
    expect(lineAmount({ quantity: "", unitPrice: "90000" })).toBe(0);
    expect(totalAmount([{ quantity: "3", unitPrice: "" }])).toBe(0);
  });
});
