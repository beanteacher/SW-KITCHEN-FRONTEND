import { describe, expect, it } from "vitest";
import { z } from "zod";
import { todayIso } from "@/shared/lib";
import { EstimateWriteSchema } from "./estimateWriteSchema";

const valid: EstimateWriteSchema.FormValues = {
  storeArea: "25",
  kitchenArea: "6.5",
  gasType: "LNG",
  powerType: "THREE",
  zipCode: "12773",
  address: "경기 광주시 오포읍 문형산길 00",
  addressDetail: "1층",
  deliveryDate: "",
  staffComment: "",
  items: [
    {
      key: "a",
      id: 7,
      itemType: "STOCK",
      itemName: "스텐 작업대",
      spec: "1500*600*800",
      productCode: "WSWT-00016-02",
      quantity: "1",
      unitPrice: "320000",
      visibleQty: 1,
    },
  ],
};

const custom: EstimateWriteSchema.ItemValues = {
  key: "c",
  itemType: "CUSTOM",
  itemName: "맞춤 싱크대",
  spec: "2400*700*850",
  productCode: null,
  quantity: "1",
  unitPrice: "1200000",
  visibleQty: null,
};

const errorsOf = (values: EstimateWriteSchema.FormValues) => {
  const result = EstimateWriteSchema.FormSchema.safeParse(values);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
};

describe("견적서 작성 — 현장 확인 정보", () => {
  it("요청서에서 옮겨 온 값 그대로면 통과한다 (납품 예정일·의견은 비워도 된다)", () => {
    expect(errorsOf(valid)).toEqual({});
    expect(errorsOf({ ...valid, deliveryDate: todayIso() })).toEqual({});
  });

  it("평수는 0.1~9,999.9 에 소수 첫째 자리까지만 받는다", () => {
    expect(errorsOf({ ...valid, storeArea: "" }).storeArea).toEqual(["매장 평수를 입력해 주세요."]);
    expect(errorsOf({ ...valid, kitchenArea: "0" }).kitchenArea).toBeDefined();
    expect(errorsOf({ ...valid, kitchenArea: "6.55" }).kitchenArea).toBeDefined();
    expect(errorsOf({ ...valid, storeArea: "10000" }).storeArea).toBeDefined();
  });

  it("상세 주소가 비었거나 납품 예정일이 오늘 전이면 막는다", () => {
    expect(errorsOf({ ...valid, addressDetail: " " }).addressDetail).toEqual([
      "상세 주소를 입력해 주세요.",
    ]);
    expect(errorsOf({ ...valid, deliveryDate: "2000-01-01" }).deliveryDate).toBeDefined();
  });

  it("담당자 의견은 2,000자까지다", () => {
    expect(errorsOf({ ...valid, staffComment: "가".repeat(2000) })).toEqual({});
    expect(errorsOf({ ...valid, staffComment: "가".repeat(2001) }).staffComment).toBeDefined();
  });

  it("품목이 하나도 없으면 막는다", () => {
    expect(errorsOf({ ...valid, items: [] }).items).toEqual(["품목을 넣어 주세요."]);
  });
});

describe("견적서 작성 — 품목 줄", () => {
  const lineErrors = (item: EstimateWriteSchema.ItemValues) => {
    const result = EstimateWriteSchema.ItemSchema.safeParse(item);
    return result.success ? {} : z.flattenError(result.error).fieldErrors;
  };

  it("수량은 1~999 정수다", () => {
    expect(lineErrors({ ...custom, quantity: "999" })).toEqual({});
    expect(lineErrors({ ...custom, quantity: "" }).quantity).toEqual(["수량은 1~999입니다."]);
    expect(lineErrors({ ...custom, quantity: "0" }).quantity).toEqual(["수량은 1~999입니다."]);
    expect(lineErrors({ ...custom, quantity: "1000" }).quantity).toEqual(["수량은 1~999입니다."]);
  });

  it("주문제작품은 품명·규격·단가가 모두 있어야 한다", () => {
    expect(lineErrors(custom)).toEqual({});
    expect(lineErrors({ ...custom, itemName: " " }).itemName).toEqual(["품명을 입력해 주세요."]);
    expect(lineErrors({ ...custom, spec: "" }).spec).toEqual(["규격을 입력해 주세요."]);
    expect(lineErrors({ ...custom, unitPrice: "" }).unitPrice).toEqual(["단가를 입력해 주세요."]);
    expect(lineErrors({ ...custom, unitPrice: "1000000000" }).unitPrice).toBeDefined();
  });

  it("단가 0원은 받는다 (무상 설치 등)", () => {
    expect(lineErrors({ ...custom, unitPrice: "0" })).toEqual({});
  });
});
