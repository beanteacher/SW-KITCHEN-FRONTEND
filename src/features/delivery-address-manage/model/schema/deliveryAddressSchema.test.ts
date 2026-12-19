import { describe, expect, it } from "vitest";
import { DeliveryAddressSchema } from "./deliveryAddressSchema";

const valid: DeliveryAddressSchema.FormValues = {
  label: "광주점",
  recipientName: "홍길동",
  recipientPhone: "01012345678",
  zipCode: "12773",
  address: "경기 광주시 오포읍 문형산길 00",
  addressDetail: "1층",
  isDefault: false,
};

// 틀린 칸과 그 문구
const errors = (values: DeliveryAddressSchema.FormValues) => {
  const result = DeliveryAddressSchema.FormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => [issue.path[0], issue.message]);
};

describe("배송지 등록·수정 칸 검사", () => {
  it("다 채우면 통과한다", () => {
    expect(errors(valid)).toEqual([]);
  });

  it("글자 수 끝값과 10자리 휴대폰 번호는 통과한다", () => {
    expect(
      errors({
        ...valid,
        label: "가".repeat(30),
        recipientName: "가".repeat(20),
        recipientPhone: "0111234567",
        addressDetail: "가".repeat(50),
      }),
    ).toEqual([]);
  });

  it.each<[string, Partial<DeliveryAddressSchema.FormValues>, string, string]>([
    ["배송지 이름이 비면", { label: " " }, "label", "배송지 이름을 입력해 주세요."],
    [
      "배송지 이름이 30자를 넘으면",
      { label: "가".repeat(31) },
      "label",
      "배송지 이름은 30자 이하입니다.",
    ],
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
      { recipientPhone: "010-1234-5678" },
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
  ])("%s 막는다", (_, change, field, message) => {
    expect(errors({ ...valid, ...change })).toEqual([[field, message]]);
  });
});
