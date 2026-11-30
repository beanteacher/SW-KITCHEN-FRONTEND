import { describe, expect, it } from "vitest";
import type { ProductDto } from "@/entities/product";
import { optionBlockReason } from "./optionPick";

const option = (stockQty: number | null, visibleQty: number | null) =>
  ({ id: 1, stockQty, visibleQty }) as ProductDto.AdminSummaryOption;

describe("견적 품목으로 고를 수 있는 상품 코드", () => {
  it("이미 품목에 있으면 고를 수 없다", () => {
    expect(optionBlockReason(option(3, 3), new Set([1]))).toBe(
      "이미 품목에 있습니다. 품목 표에서 수량을 바꿔 주세요.",
    );
  });

  it("재고품·중고품인데 판매 가능이 0 이면 고를 수 없다", () => {
    expect(optionBlockReason(option(1, 0), new Set())).toBe("판매 가능 수량이 없습니다.");
  });

  it("신제품(재고를 세지 않음)과 판매 가능이 있는 옵션은 고를 수 있다", () => {
    expect(optionBlockReason(option(null, null), new Set())).toBeNull();
    expect(optionBlockReason(option(2, 1), new Set([9]))).toBeNull();
  });
});
