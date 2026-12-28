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
  escrow: false,
  customAgreed: true,
  save: false,
  saveLabel: "",
  saveAsDefault: false,
};

// 틀린 칸과 그 문구
const errors = (values: CheckoutSchema.FormValues) => {
  const result = CheckoutSchema.FormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => [issue.path[0], issue.message]);
};

describe("주문서 칸 검사", () => {
  it("다 채우면 통과한다", () => {
    expect(errors(valid)).toEqual([]);
  });

  it("글자 수 끝값까지는 통과한다", () => {
    expect(
      errors({
        ...valid,
        recipientName: "가".repeat(20),
        addressDetail: "가".repeat(50),
        deliveryRequest: "가".repeat(100),
        save: true,
        saveLabel: "가".repeat(30),
      }),
    ).toEqual([]);
  });

  it.each<[string, Partial<CheckoutSchema.FormValues>, string, string]>([
    ["받는 사람이 비면", { recipientName: " " }, "recipientName", "받는 사람을 입력해 주세요."],
    [
      "받는 사람이 20자를 넘으면",
      { recipientName: "가".repeat(21) },
      "recipientName",
      "받는 사람은 20자 이하입니다.",
    ],
    [
      "휴대폰 번호가 비면",
      { recipientPhone: "" },
      "recipientPhone",
      "휴대폰 번호를 입력해 주세요.",
    ],
    [
      "휴대폰 번호 형식이 틀리면",
      { recipientPhone: "0212345678" },
      "recipientPhone",
      "휴대폰 번호 형식이 맞지 않습니다.",
    ],
    ["주소를 검색하지 않으면", { zipCode: "" }, "zipCode", "주소를 검색해 주세요."],
    ["상세 주소가 비면", { addressDetail: " " }, "addressDetail", "상세 주소를 입력해 주세요."],
    [
      "상세 주소가 50자를 넘으면",
      { addressDetail: "가".repeat(51) },
      "addressDetail",
      "상세 주소는 50자 이하입니다.",
    ],
    [
      "배송 요청 사항이 100자를 넘으면",
      { deliveryRequest: "가".repeat(101) },
      "deliveryRequest",
      "배송 요청 사항은 100자 이하입니다.",
    ],
    [
      "배송지 이름이 30자를 넘으면",
      { save: true, saveLabel: "가".repeat(31) },
      "saveLabel",
      "배송지 이름은 30자 이하입니다.",
    ],
    [
      "저장을 체크하고 배송지 이름이 비면",
      { save: true },
      "saveLabel",
      "배송지 이름을 입력해 주세요.",
    ],
    [
      "주문제작품 안내에 동의하지 않으면",
      { customAgreed: false },
      "customAgreed",
      "주문제작품 안내에 동의해 주세요.",
    ],
  ])("%s 막는다", (_, change, field, message) => {
    expect(errors({ ...valid, ...change })).toEqual([[field, message]]);
  });
});
