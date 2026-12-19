import { describe, expect, it } from "vitest";
import { emptyOption, toFormValues } from "../../lib/productFormValues";
import { ProductSchema, type FormValues, type OptionValues } from "./productSchema";

const image = { key: "products/00000000-0000-0000-0000-000000000000.jpg" };

function option(overrides: Partial<OptionValues> = {}): OptionValues {
  return {
    ...emptyOption(),
    widthMm: "1260",
    depthMm: "800",
    heightMm: "1900",
    listPrice: "2000000",
    stockQty: "5",
    mainImage: image,
    ...overrides,
  };
}

function valid(overrides: Partial<FormValues> = {}): FormValues {
  return {
    ...toFormValues(),
    categoryId: 12,
    name: "업소용 냉장고",
    salesType: "STOCK",
    manufacturer: "우성",
    origin: "국산",
    options: [option()],
    ...overrides,
  };
}

// 오류를 "칸 경로: 문구" 로 모아 본다
function issues(values: FormValues) {
  const result = ProductSchema.ProductFormSchema.safeParse(values);
  return result.error?.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`) ?? [];
}

describe("제품 입력 검사", () => {
  it("필수 칸을 채운 제품은 통과한다", () => {
    expect(issues(valid())).toEqual([]);
  });

  it("빈 폼은 필수 칸마다 문구를 준다", () => {
    expect(issues(toFormValues())).toEqual([
      "name: 제품명을 입력해 주세요.",
      "manufacturer: 제조사를 입력해 주세요.",
      "origin: 원산지를 입력해 주세요.",
      "categoryId: 분류를 골라 주세요.",
      "salesType: 판매 구분을 골라 주세요.",
      "options.0.widthMm: 가로를 입력해 주세요.",
      "options.0.depthMm: 세로를 입력해 주세요.",
      "options.0.heightMm: 높이를 입력해 주세요.",
      "options.0.listPrice: 정상가를 입력해 주세요.",
      "options.0.mainImage: 대표 이미지를 올려 주세요.",
    ]);
  });

  it("할인: 정률은 1~99, 정액은 정상가보다 작아야 한다", () => {
    expect(
      issues(valid({ options: [option({ discountType: "RATE", discountValue: "100" })] })),
    ).toEqual(["options.0.discountValue: 할인율은 1~99% 입니다."]);
    expect(
      issues(valid({ options: [option({ discountType: "AMOUNT", discountValue: "2000000" })] })),
    ).toEqual(["options.0.discountValue: 할인 금액은 1원 이상, 정상가보다 작아야 합니다."]);
  });

  it("치수가 같은 옵션은 뒤 줄 가로 칸에 앞 줄 번호를 알려 준다", () => {
    expect(issues(valid({ options: [option(), option({ widthMm: "1500" }), option()] }))).toEqual([
      "options.2.widthMm: 1번과 치수가 같습니다",
    ]);
  });

  it("상품 상세정보 항목이 겹치면 뒤 줄에 알려 준다 (앞뒤 공백은 빼고 비교)", () => {
    const specs = [
      { name: "소비전력", value: "1300W" },
      { name: " 소비전력 ", value: "1500W" },
    ];
    expect(issues(valid({ specs }))).toEqual(["specs.1.name: 같은 항목이 이미 있습니다"]);
  });

  it("재고품은 재고가 필수이고, 예약보다 적을 수 없다. 신제품은 재고를 보지 않는다", () => {
    expect(issues(valid({ options: [option({ stockQty: "" })] }))).toEqual([
      "options.0.stockQty: 재고를 입력해 주세요.",
    ]);
    expect(issues(valid({ options: [option({ stockQty: "1", reservedQty: 2 })] }))).toEqual([
      "options.0.stockQty: 예약 2개 이상",
    ]);
    expect(issues(valid({ salesType: "NEW", options: [option({ stockQty: "" })] }))).toEqual([]);
  });

  it("지울 옵션은 검사하지 않고, 남은 옵션이 없으면 1개 이상 넣으라고 한다", () => {
    const removed = option({ id: 1, removed: true, widthMm: "" });
    expect(issues(valid({ options: [removed, option()] }))).toEqual([]);
    expect(issues(valid({ options: [removed] }))).toEqual([
      "options: 옵션을 1개 이상 넣어 주세요.",
    ]);
  });
});

describe("제품 입력 칸마다", () => {
  const images = (count: number) => Array.from({ length: count }, () => image);
  const specs = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ name: `항목${i}`, value: "내용" }));

  it("끝값은 통과한다", () => {
    expect(
      issues(
        valid({
          name: "가".repeat(100),
          manufacturer: "가".repeat(50),
          origin: "가".repeat(30),
          description: "가".repeat(5000),
          specs: [{ name: "가".repeat(30), value: "가".repeat(100) }, ...specs(29)],
          images: images(10),
          detailImages: images(20),
          options: [
            option({
              modelName: "가".repeat(50),
              widthMm: "20000",
              depthMm: "1",
              heightMm: "20000",
              listPrice: "999999999",
              stockQty: "99999",
              images: images(10),
            }),
          ],
        }),
      ),
    ).toEqual([]);
    expect(issues(valid({ options: [option({ stockQty: "0" })] }))).toEqual([]);
  });

  it.each<[string, Partial<FormValues>, string]>([
    ["제품명이 100자를 넘으면", { name: "가".repeat(101) }, "name: 제품명은 100자 이하입니다."],
    [
      "제조사가 50자를 넘으면",
      { manufacturer: "가".repeat(51) },
      "manufacturer: 제조사는 50자 이하입니다.",
    ],
    ["원산지가 30자를 넘으면", { origin: "가".repeat(31) }, "origin: 원산지는 30자 이하입니다."],
    [
      "설명이 5,000자를 넘으면",
      { description: "가".repeat(5001) },
      "description: 설명은 5,000자 이하입니다.",
    ],
    [
      "상품 상세정보가 30줄을 넘으면",
      { specs: specs(31) },
      "specs: 상품 상세정보는 30줄까지입니다.",
    ],
    [
      "상세정보 항목이 비면",
      { specs: [{ name: " ", value: "내용" }] },
      "specs.0.name: 항목을 입력해 주세요.",
    ],
    [
      "상세정보 항목이 30자를 넘으면",
      { specs: [{ name: "가".repeat(31), value: "내용" }] },
      "specs.0.name: 항목은 30자 이하입니다.",
    ],
    [
      "상세정보 내용이 비면",
      { specs: [{ name: "항목", value: "" }] },
      "specs.0.value: 내용을 입력해 주세요.",
    ],
    [
      "상세정보 내용이 100자를 넘으면",
      { specs: [{ name: "항목", value: "가".repeat(101) }] },
      "specs.0.value: 내용은 100자 이하입니다.",
    ],
    [
      "추가 이미지가 10장을 넘으면",
      { images: images(11) },
      "images: 추가 이미지는 10장까지입니다.",
    ],
    [
      "상세 이미지가 20장을 넘으면",
      { detailImages: images(21) },
      "detailImages: 상세 이미지는 20장까지입니다.",
    ],
  ])("%s 막는다", (_, change, message) => {
    expect(issues(valid(change))).toEqual([message]);
  });

  it.each<[string, Partial<OptionValues>, string]>([
    [
      "모델명이 50자를 넘으면",
      { modelName: "가".repeat(51) },
      "options.0.modelName: 모델명은 50자 이하입니다.",
    ],
    ["가로가 0이면", { widthMm: "0" }, "options.0.widthMm: 가로는 1~20,000mm 입니다."],
    [
      "세로가 20,000을 넘으면",
      { depthMm: "20001" },
      "options.0.depthMm: 세로는 1~20,000mm 입니다.",
    ],
    ["높이가 숫자가 아니면", { heightMm: "1.5" }, "options.0.heightMm: 높이는 1~20,000mm 입니다."],
    [
      "정상가가 999,999,999원을 넘으면",
      { listPrice: "1000000000" },
      "options.0.listPrice: 정상가는 1~999,999,999원입니다.",
    ],
    [
      "할인율을 비우면",
      { discountType: "RATE", discountValue: "" },
      "options.0.discountValue: 할인율을 입력해 주세요.",
    ],
    [
      "할인 금액을 비우면",
      { discountType: "AMOUNT", discountValue: "" },
      "options.0.discountValue: 할인 금액을 입력해 주세요.",
    ],
    [
      "재고가 99,999를 넘으면",
      { stockQty: "100000" },
      "options.0.stockQty: 재고는 0~99,999개입니다.",
    ],
    [
      "옵션 추가 이미지가 10장을 넘으면",
      { images: images(11) },
      "options.0.images: 옵션 추가 이미지는 10장까지입니다.",
    ],
  ])("옵션: %s 막는다", (_, change, message) => {
    expect(issues(valid({ options: [option(change)] }))).toEqual([message]);
  });
});
