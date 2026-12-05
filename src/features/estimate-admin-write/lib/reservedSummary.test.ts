import { describe, expect, it } from "vitest";
import type { EstimateDto } from "@/entities/estimate";
import { reservedSummary } from "./reservedSummary";

const item = (itemType: EstimateDto.ItemType, itemName: string, quantity: number) =>
  ({ itemType, itemName, quantity }) as EstimateDto.AdminItem;

describe("견적 취소 창 — 잡아 둔 품목", () => {
  it("저장된 견적서의 재고품·중고품만 '이름 N개'로 잇는다", () => {
    const estimate = {
      items: [
        item("STOCK", "스텐 작업대", 1),
        item("NEW", "4구 렌지", 1),
        item("USED", "상부선반", 2),
        item("CUSTOM", "맞춤 싱크대", 1),
      ],
    } as EstimateDto.AdminEstimate;
    expect(reservedSummary(estimate)).toBe("스텐 작업대 1개 · 상부선반 2개");
  });

  it("견적서가 없거나 잡아 둔 품목이 없으면 빈 글자", () => {
    expect(reservedSummary(null)).toBe("");
    expect(
      reservedSummary({ items: [item("NEW", "4구 렌지", 1)] } as EstimateDto.AdminEstimate),
    ).toBe("");
  });
});
