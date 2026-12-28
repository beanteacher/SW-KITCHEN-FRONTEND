import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api";
import {
  blockedNote,
  checkClaim,
  claimFailure,
  dropBlocked,
  refundEstimate,
  type ClaimDraft,
} from "./claimCheck";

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

  it("빈 칸마다 문구를 단다. 교환이면 '교환할 상품'", () => {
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

  it("반품인데 상품을 고르지 않으면 '반품할 상품'", () => {
    expect(checkClaim({ ...draft, picked: {} }, false)).toEqual({
      items: "반품할 상품을 선택해 주세요.",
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

describe("고를 수 없는 상품", () => {
  const stock = { id: 7, itemType: "STOCK", claimableQty: 2, changeOfMindAllowed: true } as const;
  const late = { ...stock, id: 8, changeOfMindAllowed: false };
  const custom = { ...late, id: 9, itemType: "CUSTOM" } as const;

  it("단순 변심일 때만 7일이 지난 상품과 주문제작품을 막는다", () => {
    expect(blockedNote(stock, "CHANGE_OF_MIND")).toBeNull();
    expect(blockedNote(late, "CHANGE_OF_MIND")).toEqual({
      text: "단순 변심은 배송 완료일로부터 7일 이내에만 신청할 수 있습니다",
      rule: true,
    });
    expect(blockedNote(custom, "CHANGE_OF_MIND")?.text).toBe(
      "주문제작품은 단순 변심으로 반품·교환할 수 없습니다",
    );
    expect(blockedNote(late, null)).toBeNull();
    expect(blockedNote(custom, "DEFECT")).toBeNull();
    expect(blockedNote(custom, "WRONG_ITEM")).toBeNull();
  });

  it("남은 수량이 없으면 사유와 상관없이 막는다", () => {
    expect(blockedNote({ ...stock, claimableQty: 0 }, "DEFECT")).toEqual({
      text: "이미 신청했거나 반품된 상품입니다",
      rule: false,
    });
  });

  it("단순 변심으로 바꾸면 막힌 상품만 고른 것에서 빠진다", () => {
    const picked = { 7: 2, 8: 1, 9: 1 };
    expect(dropBlocked([stock, late, custom], picked, "CHANGE_OF_MIND")).toEqual({ 7: 2 });
    expect(dropBlocked([stock, late, custom], picked, "DEFECT")).toEqual(picked);
  });
});

describe("반품·교환 신청 실패 때 보일 것", () => {
  const error = (code: string, fieldErrors: { field: string; message: string }[] = []) =>
    new ApiError(409, code, "서버 문구", fieldErrors);

  it("items[i] 칸 오류는 보낸 순서의 품목 줄에 단다", () => {
    expect(
      claimFailure(
        error("VALIDATION_ERROR", [
          { field: "items[1].quantity", message: "수량은 1개 이상입니다." },
        ]),
        [7, 8],
      ),
    ).toEqual({ kind: "items", errors: { 8: "수량은 1개 이상입니다." } });
  });

  it("신청할 수 없는 주문이면 서버 문구로 신청 불가 창", () => {
    expect(claimFailure(error("CLAIM_NOT_ALLOWED"), [7])).toEqual({
      kind: "blocked",
      message: "서버 문구",
    });
  });

  it("환불 계좌가 없다고 하면 은행 칸에 문구를 단다", () => {
    expect(claimFailure(error("REFUND_ACCOUNT_REQUIRED"), [7])).toEqual({
      kind: "fields",
      errors: { refundAccount: { bankCode: "환불받을 계좌를 입력해 주세요." } },
    });
  });

  it("환불 계좌 칸 오류는 그 칸에, 나머지는 첫 칸 문구나 서버 문구", () => {
    expect(
      claimFailure(
        error("VALIDATION_ERROR", [
          { field: "refundAccount.holder", message: "예금주를 입력해 주세요." },
        ]),
        [7],
      ),
    ).toEqual({ kind: "fields", errors: { refundAccount: { holder: "예금주를 입력해 주세요." } } });
    expect(
      claimFailure(
        error("VALIDATION_ERROR", [
          { field: "reasonDetail", message: "설명은 1,000자 이하입니다." },
        ]),
        [7],
      ),
    ).toEqual({ kind: "message", message: "설명은 1,000자 이하입니다." });
    expect(claimFailure(error("INTERNAL_ERROR"), [7])).toEqual({
      kind: "message",
      message: "서버 문구",
    });
  });
});
