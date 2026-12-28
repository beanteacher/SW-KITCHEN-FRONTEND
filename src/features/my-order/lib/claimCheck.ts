import {
  checkRefundAccount,
  refundAccountServerErrors,
  type OrderDto,
  type RefundAccountErrors,
} from "@/entities/order";
import type { ApiError } from "@/shared/api";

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

// 이 상품을 고를 수 없는 이유. rule 은 규칙 때문에 막힌 것(빨간 글씨), 아니면 남은 수량이 없는 것
export function blockedNote(
  item: Pick<OrderDto.Item, "itemType" | "claimableQty" | "changeOfMindAllowed">,
  reason: OrderDto.ClaimReason | null,
): { text: string; rule: boolean } | null {
  if (item.claimableQty === 0) return { text: "이미 신청했거나 반품된 상품입니다", rule: false };
  if (reason !== "CHANGE_OF_MIND" || item.changeOfMindAllowed) return null;
  return {
    text:
      item.itemType === "CUSTOM"
        ? "주문제작품은 단순 변심으로 반품·교환할 수 없습니다"
        : "단순 변심은 배송 완료일로부터 7일 이내에만 신청할 수 있습니다",
    rule: true,
  };
}

// 사유를 바꾸면 고를 수 없게 된 상품을 고른 것에서 뺀다
export function dropBlocked(
  items: Pick<OrderDto.Item, "id" | "itemType" | "claimableQty" | "changeOfMindAllowed">[],
  picked: Record<number, number>,
  reason: OrderDto.ClaimReason,
): Record<number, number> {
  return Object.fromEntries(
    items
      .filter((item) => picked[item.id] && !blockedNote(item, reason))
      .map((item) => [item.id, picked[item.id]]),
  );
}

export type ClaimFailure =
  // 그 사이 수량이 바뀌었을 때 품목 줄 아래 서버 문구 (품목 id → 문구)
  | { kind: "items"; errors: Record<number, string> }
  | { kind: "blocked"; message: string }
  | { kind: "fields"; errors: ClaimErrors }
  | { kind: "message"; message: string };

// 신청이 서버에서 막혔을 때 화면에 무엇을 보일지. itemIds 는 보낸 items 순서
export function claimFailure(error: ApiError, itemIds: number[]): ClaimFailure {
  const byItem: Record<number, string> = {};
  error.fieldErrors.forEach(({ field, message }) => {
    const index = /^items\[(\d+)\]/.exec(field)?.[1];
    if (index !== undefined && itemIds[Number(index)] !== undefined)
      byItem[itemIds[Number(index)]] = message;
  });
  if (Object.keys(byItem).length > 0) return { kind: "items", errors: byItem };
  if (error.code === "CLAIM_NOT_ALLOWED") return { kind: "blocked", message: error.message };
  if (error.code === "REFUND_ACCOUNT_REQUIRED")
    return {
      kind: "fields",
      errors: { refundAccount: { bankCode: "환불받을 계좌를 입력해 주세요." } },
    };
  const account = refundAccountServerErrors(error.fieldErrors);
  if (Object.keys(account).length > 0)
    return { kind: "fields", errors: { refundAccount: account } };
  return { kind: "message", message: error.fieldErrors[0]?.message ?? error.message };
}
