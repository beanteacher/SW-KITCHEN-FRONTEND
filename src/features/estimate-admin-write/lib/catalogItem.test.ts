import { describe, expect, it } from "vitest";
import type { ProductDto } from "@/entities/product";
import { toCatalogItem } from "./catalogItem";

describe("고른 옵션을 품목 줄로", () => {
  it("판매 구분·제품명·규격·상품 코드·판매가를 옮기고 수량은 1 로 둔다", () => {
    const product = { id: 16, name: "스텐 작업대", salesType: "STOCK" } as ProductDto.AdminSummary;
    const option = {
      id: 503,
      productCode: "WSWT-00016-02",
      widthMm: 1500,
      depthMm: 600,
      heightMm: 800,
      salePrice: 320000,
      stockQty: 2,
      visibleQty: 1,
    } as ProductDto.AdminSummaryOption;

    expect(toCatalogItem(product, option)).toEqual({
      key: expect.any(String),
      productOptionId: 503,
      itemType: "STOCK",
      itemName: "스텐 작업대",
      spec: "1500*600*800",
      productCode: "WSWT-00016-02",
      quantity: "1",
      unitPrice: "320000",
      visibleQty: 1,
    });
  });
});
