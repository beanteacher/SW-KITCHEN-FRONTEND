import { describe, expect, it } from "vitest";
import type { CartDto } from "@/entities/cart";
import { formatCartSpec, groupByManufacturer, isPickable, summarize } from "./cartSummary";

const item = (over: Partial<CartDto.Item>) =>
  ({
    listPrice: 0,
    salePrice: 0,
    quantity: 1,
    maxQty: 99,
    purchasable: true,
    manufacturer: "대성",
    ...over,
  }) as CartDto.Item;

describe("장바구니 금액 칸", () => {
  it("정상가 합·할인 금액·판매가 합·할인율을 계산한다", () => {
    expect(
      summarize([
        item({ listPrice: 2_000_000, salePrice: 1_800_000, quantity: 1 }),
        item({ listPrice: 100_000, salePrice: 100_000, quantity: 2 }),
      ]),
    ).toEqual({ listTotal: 2_200_000, discount: 200_000, saleTotal: 2_000_000, rate: 9, count: 2 });
  });

  it("고른 줄이 없으면 모두 0", () => {
    expect(summarize([])).toEqual({ listTotal: 0, discount: 0, saleTotal: 0, rate: 0, count: 0 });
  });
});

describe("고를 수 있는 줄", () => {
  it("살 수 없거나 담은 수량이 남은 수량을 넘으면 고를 수 없다", () => {
    expect(isPickable(item({ quantity: 2, maxQty: 2 }))).toBe(true);
    expect(isPickable(item({ quantity: 3, maxQty: 2 }))).toBe(false);
    expect(isPickable(item({ purchasable: false, maxQty: 0 }))).toBe(false);
  });
});

describe("제조사 묶음", () => {
  it("담은 순서대로 제조사마다 묶는다", () => {
    const rows = [
      item({ productOptionId: 1, manufacturer: "대성" }),
      item({ productOptionId: 2, manufacturer: "우성" }),
      item({ productOptionId: 3, manufacturer: "대성" }),
    ];
    expect(
      groupByManufacturer(rows).map((g) => [g.manufacturer, g.rows.map((r) => r.productOptionId)]),
    ).toEqual([
      ["대성", [1, 3]],
      ["우성", [2]],
    ]);
  });
});

it("규격을 쉼표와 × 로 보여 준다", () => {
  expect(formatCartSpec("1260*800*1900")).toBe("1,260×800×1,900 mm");
});
