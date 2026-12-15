import { describe, expect, it } from "vitest";
import { CheckoutSchema } from "./checkoutSchema";

const valid: CheckoutSchema.FormValues = {
  recipientName: "홍길동",
  recipientPhone: "01012345678",
  zipCode: "12773",
  address: "경기 광주시 오포읍 문형산길 00",
  addressDetail: "1층",
  deliveryRequest: "",
  paymentMethod: "CARD",
  save: false,
  saveLabel: "",
  saveAsDefault: false,
};

const fields = (values: CheckoutSchema.FormValues) => {
  const result = CheckoutSchema.FormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.path[0]);
};

describe("주문서 칸 검사", () => {
  it("다 채우면 통과한다", () => {
    expect(fields(valid)).toEqual([]);
  });

  it("배송지 목록에 저장을 체크하면 배송지 이름이 필수다", () => {
    expect(fields({ ...valid, save: true })).toEqual(["saveLabel"]);
    expect(fields({ ...valid, save: true, saveLabel: "광주점" })).toEqual([]);
  });

  it("주소를 검색하지 않으면 막는다", () => {
    expect(fields({ ...valid, zipCode: "" })).toEqual(["zipCode"]);
  });
});
