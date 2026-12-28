import { describe, expect, it } from "vitest";
import { checkRefundAccount, refundAccountServerErrors } from "./refundAccount";

const valid = { bankCode: "KOOKMIN", accountNo: "12345678901234567890", holder: "가".repeat(20) };

describe("환불 계좌 칸 검사", () => {
  it("다 채우면 통과한다 (계좌 번호 20자리, 예금주 20자까지)", () => {
    expect(checkRefundAccount(valid)).toEqual({});
  });

  it.each([
    ["은행을 고르지 않으면", { bankCode: "" }, "bankCode", "은행을 골라 주세요."],
    ["계좌 번호가 비면", { accountNo: "" }, "accountNo", "계좌 번호를 입력해 주세요."],
    [
      "계좌 번호에 숫자 말고 다른 글자가 있으면",
      { accountNo: "123-45" },
      "accountNo",
      "계좌 번호는 숫자만 20자까지 입력해 주세요.",
    ],
    [
      "계좌 번호가 20자리를 넘으면",
      { accountNo: "1".repeat(21) },
      "accountNo",
      "계좌 번호는 숫자만 20자까지 입력해 주세요.",
    ],
    ["예금주가 비면", { holder: " " }, "holder", "예금주를 입력해 주세요."],
    ["예금주가 20자를 넘으면", { holder: "가".repeat(21) }, "holder", "예금주는 20자 이하입니다."],
  ])("%s 막는다", (_, change, field, message) => {
    expect(checkRefundAccount({ ...valid, ...change })).toEqual({ [field]: message });
  });

  it("서버가 돌려준 refundAccount 칸 오류만 칸별로 옮긴다", () => {
    expect(
      refundAccountServerErrors([
        { field: "refundAccount.holder", message: "예금주는 20자 이하입니다." },
        { field: "version", message: "다른 칸" },
      ]),
    ).toEqual({ holder: "예금주는 20자 이하입니다." });
  });
});
