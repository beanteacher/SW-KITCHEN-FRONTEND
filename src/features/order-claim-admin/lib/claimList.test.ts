import { describe, expect, it } from "vitest";
import type { OrderDto } from "@/entities/order";
import { claimItemsLabel, isStockShort, parseClaimListParams, toClaimListQuery } from "./claimList";

const parse = (query: string) => parseClaimListParams(new URLSearchParams(query));

describe("반품·교환 관리 주소", () => {
  it("처음은 신청 탭 1페이지이고 주소에 남기지 않는다", () => {
    expect(parse("")).toEqual({ tab: "REQUESTED", page: 1 });
    expect(toClaimListQuery({ tab: "REQUESTED", page: 1 })).toBe("");
  });

  it("탭·페이지를 읽고 쓴다. 이상한 값은 처음으로", () => {
    expect(parse("tab=approved&page=2")).toEqual({ tab: "APPROVED", page: 2 });
    expect(toClaimListQuery({ tab: "REJECTED", page: 3 })).toBe("tab=rejected&page=3");
    expect(parse("tab=x&page=0")).toEqual({ tab: "REQUESTED", page: 1 });
  });
});

describe("상품 칸", () => {
  it("한 품목은 이름과 수량, 여럿이면 외 N건", () => {
    expect(claimItemsLabel([{ itemName: "튀김기 2조", quantity: 1 }])).toBe("튀김기 2조 1개");
    expect(
      claimItemsLabel([
        { itemName: "튀김기 2조", quantity: 1 },
        { itemName: "제빙기", quantity: 2 },
        { itemName: "작업대", quantity: 1 },
      ]),
    ).toBe("튀김기 2조 1개 외 2건");
  });
});

describe("교환 남은 수량 모자람", () => {
  const item = (quantity: number, visibleQty: number | null) =>
    ({ quantity, visibleQty }) as OrderDto.AdminClaimItem;

  it("재고품·중고품 남은 수량이 신청 수량보다 적으면 모자람", () => {
    expect(isStockShort({ claimType: "EXCHANGE", items: [item(1, 0)] })).toBe(true);
    expect(isStockShort({ claimType: "EXCHANGE", items: [item(2, 2)] })).toBe(false);
  });

  it("신제품(남은 수량 없음)과 반품은 보지 않는다", () => {
    expect(isStockShort({ claimType: "EXCHANGE", items: [item(1, null)] })).toBe(false);
    expect(isStockShort({ claimType: "RETURN", items: [item(1, 0)] })).toBe(false);
  });
});
