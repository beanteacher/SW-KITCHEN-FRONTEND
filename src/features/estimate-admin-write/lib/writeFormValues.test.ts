import { describe, expect, it } from "vitest";
import type { EstimateDto } from "@/entities/estimate";
import { toWriteFormValues } from "./writeFormValues";

const request = {
  storeArea: 25,
  kitchenArea: 6,
  gasType: "LNG",
  powerType: null,
  zipCode: "12773",
  address: "경기 광주시 오포읍 문형산길 00",
  addressDetail: "1층",
} as EstimateDto.Sheet;

const estimate = {
  storeArea: 25,
  kitchenArea: 6.5,
  gasType: "LPG",
  powerType: "THREE",
  zipCode: "12774",
  address: "경기 광주시 오포읍 다른길 1",
  addressDetail: "2층",
  deliveryDate: "2026-12-10",
  staffComment: null,
  items: [
    {
      id: 11,
      lineNo: 1,
      itemType: "CUSTOM",
      productOptionId: null,
      productCode: null,
      itemName: "맞춤 싱크대",
      spec: "2400*700*850",
      quantity: 1,
      unitPrice: 1200000,
      amount: 1200000,
      salePrice: null,
      visibleQty: null,
    },
    {
      id: 12,
      lineNo: 2,
      itemType: "USED",
      productOptionId: 30,
      productCode: "WSSH-00003-01",
      itemName: "상부선반",
      spec: "1500*350*770",
      quantity: 2,
      unitPrice: 90000,
      amount: 180000,
      salePrice: 95000,
      visibleQty: 2,
    },
  ],
} as EstimateDto.AdminEstimate;

describe("견적서 작성 폼 처음 값", () => {
  it("견적서가 없으면 요청서 값을 옮겨 온다. 전기를 모르면 미확인으로 둔다", () => {
    expect(toWriteFormValues(request, null)).toEqual({
      storeArea: "25",
      kitchenArea: "6",
      gasType: "LNG",
      powerType: "UNKNOWN",
      zipCode: "12773",
      address: "경기 광주시 오포읍 문형산길 00",
      addressDetail: "1층",
      deliveryDate: "",
      staffComment: "",
      items: [],
    });
  });

  it("견적서가 있으면 견적서 값을 쓴다", () => {
    expect(toWriteFormValues(request, estimate)).toMatchObject({
      kitchenArea: "6.5",
      gasType: "LPG",
      powerType: "THREE",
      zipCode: "12774",
      addressDetail: "2층",
      deliveryDate: "2026-12-10",
      staffComment: "",
    });
  });

  it("견적서 품목은 서버가 준 줄 순서 그대로, 숫자 칸은 글자로 옮긴다", () => {
    const { items } = toWriteFormValues(request, estimate);
    expect(items).toEqual([
      {
        key: expect.any(String),
        id: 11,
        itemType: "CUSTOM",
        itemName: "맞춤 싱크대",
        spec: "2400*700*850",
        productCode: null,
        quantity: "1",
        unitPrice: "1200000",
        visibleQty: null,
      },
      {
        key: expect.any(String),
        id: 12,
        productOptionId: 30,
        itemType: "USED",
        itemName: "상부선반",
        spec: "1500*350*770",
        productCode: "WSSH-00003-01",
        quantity: "2",
        unitPrice: "90000",
        visibleQty: 2,
      },
    ]);
    // 줄마다 다른 key 를 준다 (지운 뒤 다시 그릴 때 줄을 헷갈리지 않게)
    expect(new Set(items.map((item) => item.key)).size).toBe(2);
  });
});
