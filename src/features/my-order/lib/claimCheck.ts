import type { OrderDto } from "@/entities/order";
import { checkRefundAccount, type RefundAccountErrors } from "./refundAccount";

export interface ClaimDraft {
  claimType: OrderDto.ClaimType;
  // 고른 품목 id → 수량
  picked: Record<number, number>;
  reasonType: OrderDto.ClaimReason | null;
  reasonDetail: string;
  noticeAgreed: boolean;
  refundAccount: OrderDto.RefundAccount;
}

export interface ClaimErrors {
  items?: string;
  reasonType?: string;
  reasonDetail?: string;
  noticeAgreed?: string;
  refundAccount?: RefundAccountErrors;
}

// 반품·교환 신청 칸 검사. needsRefundAccount 는 계좌 입금으로 낸 주문의 반품
export function checkClaim(draft: ClaimDraft, needsRefundAccount: boolean): ClaimErrors {
  const errors: ClaimErrors = {};
  if (Object.keys(draft.picked).length === 0)
    errors.items =
      draft.claimType === "EXCHANGE"
        ? "교환할 상품을 선택해 주세요."
        : "반품할 상품을 선택해 주세요.";
  if (!draft.reasonType) errors.reasonType = "사유를 선택해 주세요.";
  if (!draft.reasonDetail.trim()) errors.reasonDetail = "설명을 입력해 주세요.";
  if (!draft.noticeAgreed) errors.noticeAgreed = "안내를 확인하고 체크해 주세요.";
  if (needsRefundAccount) {
    const account = checkRefundAccount(draft.refundAccount);
    if (Object.keys(account).length > 0) errors.refundAccount = account;
  }
  return errors;
}

// 반품 환불 예정 금액: 고른 품목 단가 × 수량 합
export function refundEstimate(
  items: Pick<OrderDto.Item, "id" | "unitPrice">[],
  picked: Record<number, number>,
) {
  return items.reduce((sum, item) => sum + item.unitPrice * (picked[item.id] ?? 0), 0);
}
