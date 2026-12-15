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

const messages = (values: DeliveryAddressSchema.FormValues) => {
  const result = DeliveryAddressSchema.FormSchema.safeParse(values);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
};

describe("배송지 등록·수정 칸 검사", () => {
  it("다 채우면 통과한다", () => {
    expect(messages(valid)).toEqual({});
  });

  it("빈 칸은 칸마다 서버와 같은 문구를 단다", () => {
    expect(
      messages({
        ...valid,
        label: " ",
        recipientName: "",
        recipientPhone: "",
        zipCode: "",
        addressDetail: "",
      }),
    ).toEqual({
      label: "배송지 이름을 입력해 주세요.",
      recipientName: "받는 사람을 입력해 주세요.",
      recipientPhone: "휴대폰 번호를 입력해 주세요.",
      zipCode: "주소를 검색해 주세요.",
      addressDetail: "상세 주소를 입력해 주세요.",
    });
  });

  it("휴대폰 번호는 01 로 시작하는 숫자 10~11자리만 받는다", () => {
    expect(messages({ ...valid, recipientPhone: "010-1234-5678" })).toEqual({
      recipientPhone: "휴대폰 번호 형식이 맞지 않습니다.",
    });
  });
});
