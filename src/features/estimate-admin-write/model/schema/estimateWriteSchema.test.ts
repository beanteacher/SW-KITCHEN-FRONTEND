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

describe("견적서 작성 칸마다", () => {
  const AREA_RANGE = "평수는 0.1~9,999.9평, 소수 첫째 자리까지입니다.";
  const line = valid.items[0];

  it("끝값은 통과한다", () => {
    expect(
      errorsOf({
        ...valid,
        storeArea: "9999.9",
        kitchenArea: "0.1",
        address: "가".repeat(200),
        addressDetail: "가".repeat(50),
        items: Array.from({ length: 100 }, (_, i) => ({ ...line, key: String(i) })),
      }),
    ).toEqual({});
    expect(
      EstimateWriteSchema.ItemSchema.safeParse({
        ...custom,
        itemName: "가".repeat(100),
        spec: "가".repeat(50),
        unitPrice: "999999999",
      }).success,
    ).toBe(true);
  });

  it.each<[string, Partial<EstimateWriteSchema.FormValues>, string, string]>([
    ["매장 평수가 비면", { storeArea: "" }, "storeArea", "매장 평수를 입력해 주세요."],
    ["매장 평수가 9,999.9 를 넘으면", { storeArea: "10000" }, "storeArea", AREA_RANGE],
    ["주방 평수가 비면", { kitchenArea: " " }, "kitchenArea", "주방 평수를 입력해 주세요."],
    ["주방 평수가 0.1 보다 작으면", { kitchenArea: "0" }, "kitchenArea", AREA_RANGE],
    ["주방 평수가 소수 둘째 자리면", { kitchenArea: "6.55" }, "kitchenArea", AREA_RANGE],
    ["우편번호가 없으면", { zipCode: "" }, "zipCode", "주소를 검색해 주세요."],
    ["주소가 비면", { address: " " }, "address", "주소를 검색해 주세요."],
    ["주소가 200자를 넘으면", { address: "가".repeat(201) }, "address", "주소는 200자 이하입니다."],
    ["상세 주소가 비면", { addressDetail: " " }, "addressDetail", "상세 주소를 입력해 주세요."],
    [
      "상세 주소가 50자를 넘으면",
      { addressDetail: "가".repeat(51) },
      "addressDetail",
      "상세 주소는 50자 이하입니다.",
    ],
    [
      "납품 예정일이 오늘 전이면",
      { deliveryDate: "2000-01-01" },
      "deliveryDate",
      "납품 예정일은 오늘부터 고를 수 있습니다.",
    ],
    [
      "담당자 의견이 2,000자를 넘으면",
      { staffComment: "가".repeat(2001) },
      "staffComment",
      "담당자 의견은 2,000자 이하입니다.",
    ],
    ["품목이 없으면", { items: [] }, "items", "품목을 넣어 주세요."],
    [
      "품목이 100줄을 넘으면",
      { items: Array.from({ length: 101 }, (_, i) => ({ ...line, key: String(i) })) },
      "items",
      "품목은 100줄까지입니다.",
    ],
  ])("%s 막는다", (_, change, field, message) => {
    expect(errorsOf({ ...valid, ...change })).toEqual({ [field]: [message] });
  });

  // 줄 안의 칸 오류
  const lineErrors = (item: EstimateWriteSchema.ItemValues) => {
    const result = EstimateWriteSchema.ItemSchema.safeParse(item);
    return result.success ? {} : z.flattenError(result.error).fieldErrors;
  };

  it.each<[string, Partial<EstimateWriteSchema.ItemValues>, string, string]>([
    ["수량이 0이면", { quantity: "0" }, "quantity", "수량은 1~999입니다."],
    ["수량이 999를 넘으면", { quantity: "1000" }, "quantity", "수량은 1~999입니다."],
    ["주문제작품 품명이 비면", { itemName: " " }, "itemName", "품명을 입력해 주세요."],
    [
      "주문제작품 품명이 100자를 넘으면",
      { itemName: "가".repeat(101) },
      "itemName",
      "품명은 100자 이하입니다.",
    ],
    ["주문제작품 규격이 비면", { spec: "" }, "spec", "규격을 입력해 주세요."],
    [
      "주문제작품 규격이 50자를 넘으면",
      { spec: "가".repeat(51) },
      "spec",
      "규격은 50자 이하입니다.",
    ],
    ["주문제작품 단가가 비면", { unitPrice: "" }, "unitPrice", "단가를 입력해 주세요."],
    [
      "주문제작품 단가가 999,999,999원을 넘으면",
      { unitPrice: "1000000000" },
      "unitPrice",
      "단가는 0~999,999,999원입니다.",
    ],
  ])("품목 줄: %s 막는다", (_, change, field, message) => {
    expect(lineErrors({ ...custom, ...change })).toEqual({ [field]: [message] });
  });

  it("카탈로그 품목은 품명·규격·단가를 보지 않는다", () => {
    expect(lineErrors({ ...line, itemName: "", spec: "", unitPrice: "" })).toEqual({});
  });
});
