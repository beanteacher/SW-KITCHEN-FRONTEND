import { describe, expect, it } from "vitest";
import type { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";
import { basedOnOf, toCompleteBody } from "./completeBody";

const values: EstimateWriteSchema.FormValues = {
  storeArea: "30",
  kitchenArea: "8.5",
  gasType: "LNG",
  powerType: "UNKNOWN",
  zipCode: "12801",
  address: "경기 광주시 곤지암읍 곤지암천로 229",
  addressDetail: " 1층 ",
  deliveryDate: "",
  staffComment: "  ",
  items: [
    // 저장된 카탈로그 품목: 번호와 수량만
    {
      key: "a",
      id: 7,
      productOptionId: 30,
      itemType: "USED",
      itemName: "상부선반",
      spec: "1500*350*770",
      productCode: "WSSH-00003-01",
      quantity: "2",
      unitPrice: "90000",
      visibleQty: 2,
    },
    // 저장된 주문제작품: 고친 품명·규격·단가도
    {
      key: "b",
      id: 8,
      itemType: "CUSTOM",
      itemName: " 맞춤 싱크대 ",
      spec: "2400*700*850",
      productCode: null,
      quantity: "1",
      unitPrice: "1200000",
      visibleQty: null,
    },
    // 새 카탈로그 품목: 옵션 번호와 수량만 (품명·단가는 서버가 채운다)
    {
      key: "c",
      productOptionId: 503,
      itemType: "STOCK",
      itemName: "스텐 작업대",
      spec: "1500*600*800",
      productCode: "WSWT-00016-02",
      quantity: "1",
      unitPrice: "320000",
      visibleQty: 1,
    },
    // 새 주문제작품
    {
      key: "d",
      itemType: "CUSTOM",
      itemName: "후드",
      spec: "1800*900",
      productCode: null,
      quantity: "1",
      unitPrice: "0",
      visibleQty: null,
    },
  ],
};

describe("[견적 완료] 본문", () => {
  it("폼 값을 서버 모양으로 바꾼다. 빈 칸은 null, 미확인 전기는 그대로", () => {
    expect(toCompleteBody(values, "2026-11-25T10:00:00+09:00")).toEqual({
      basedOn: "2026-11-25T10:00:00+09:00",
      storeArea: 30,
      kitchenArea: 8.5,
      gasType: "LNG",
      powerType: "UNKNOWN",
      zipCode: "12801",
      address: "경기 광주시 곤지암읍 곤지암천로 229",
      addressDetail: "1층",
      deliveryDate: null,
      staffComment: null,
      items: [
        { id: 7, quantity: 2 },
        {
          id: 8,
          itemType: "CUSTOM",
          itemName: "맞춤 싱크대",
          spec: "2400*700*850",
          quantity: 1,
          unitPrice: 1200000,
        },
        { productOptionId: 503, quantity: 1 },
        { itemType: "CUSTOM", itemName: "후드", spec: "1800*900", quantity: 1, unitPrice: 0 },
      ],
    });
  });

  it("기준 시각은 견적서 수정일, 없으면 견적일, 견적서가 없으면 null", () => {
    expect(basedOnOf(null)).toBeNull();
    expect(basedOnOf({ quotedAt: "Q", revisedAt: null })).toBe("Q");
    expect(basedOnOf({ quotedAt: "Q", revisedAt: "R" })).toBe("R");
  });
});
