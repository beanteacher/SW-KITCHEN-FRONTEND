import { describe, expect, it } from "vitest";
import { checkClaim, refundEstimate, type ClaimDraft } from "./claimCheck";
import { checkRefundAccount } from "@/entities/order";

const draft: ClaimDraft = {
  claimType: "RETURN",
  picked: { 7: 1 },
  reasonType: "DEFECT",
  reasonDetail: "문이 닫히지 않습니다",
  noticeAgreed: true,
  refundAccount: { bankCode: "", accountNo: "", holder: "홍길동" },
};

describe("반품·교환 신청 칸 검사", () => {
  it("다 채우면 통과한다 (카드 결제는 환불 계좌를 보지 않는다)", () => {
    expect(checkClaim(draft, false)).toEqual({});
  });

  it("빈 칸마다 C5 문구를 단다. 교환이면 '교환할 상품'", () => {
    expect(
      checkClaim(
        {
          ...draft,
          claimType: "EXCHANGE",
          picked: {},
          reasonType: null,
          reasonDetail: " ",
          noticeAgreed: false,
        },
        false,
      ),
    ).toEqual({
      items: "교환할 상품을 선택해 주세요.",
      reasonType: "사유를 선택해 주세요.",
      reasonDetail: "설명을 입력해 주세요.",
      noticeAgreed: "안내를 확인하고 체크해 주세요.",
    });
  });

  it("계좌 입금 반품은 환불 계좌를 검사한다", () => {
    expect(checkClaim(draft, true).refundAccount).toEqual({
      bankCode: "은행을 골라 주세요.",
      accountNo: "계좌 번호를 입력해 주세요.",
    });
  });

  it("환불 예정 금액은 고른 품목 단가 × 수량 합", () => {
    expect(
      refundEstimate(
        [
          { id: 7, unitPrice: 90_000 },
          { id: 8, unitPrice: 10 },
        ],
        { 7: 2 },
      ),
    ).toBe(180_000);
  });
});

describe("환불 계좌 검사", () => {
  it("계좌 번호는 숫자만, 예금주는 20자까지", () => {
    expect(
      checkRefundAccount({ bankCode: "KOOKMIN", accountNo: "123-45", holder: "가".repeat(21) }),
    ).toEqual({
      accountNo: "계좌 번호는 숫자만 20자까지 입력해 주세요.",
      holder: "예금주는 20자 이하입니다.",
    });
  });
});
