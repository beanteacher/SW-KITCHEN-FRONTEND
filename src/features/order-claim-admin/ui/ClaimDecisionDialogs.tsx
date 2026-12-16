"use client";

import { useState } from "react";
import { CLAIM_TYPE_LABEL, type OrderDto } from "@/entities/order";
import { formatNumber } from "@/shared/lib";
import { Dialog } from "@/shared/ui";
import {
  AdminButton,
  AdminErrorNotice,
  AdminFieldError,
  AdminHint,
  AdminTextarea,
} from "@/shared/ui/admin";

interface Props {
  claim: OrderDto.AdminClaimDetail;
  pending: boolean;
  // 창 안 버튼 위 빨간 안내 (환불 실패 등)
  error: string | null;
  onClose: () => void;
}

const itemsText = (claim: OrderDto.AdminClaimDetail) =>
  claim.items.map((item) => `${item.itemName} ${item.quantity}개`).join(" · ");

const stockedText = (claim: OrderDto.AdminClaimDetail) =>
  claim.items
    .filter((item) => item.itemType === "STOCK" || item.itemType === "USED")
    .map((item) => `${item.itemName} ${item.quantity}개`)
    .join(" · ");

// [승인]: 반품은 환불·재고가 바뀌고, 교환은 같은 상품을 새로 보낸다. 되돌릴 수 없어 묻는다
export function ApproveDialog({
  claim,
  pending,
  error,
  onClose,
  onApprove,
}: Props & { onApprove: () => void }) {
  const isReturn = claim.claimType === "RETURN";
  const type = CLAIM_TYPE_LABEL[claim.claimType];
  const stocked = stockedText(claim);
  const amount = `${itemsText(claim)} ${formatNumber(claim.refundAmount)}원`;

  return (
    <Dialog
      open
      onClose={onClose}
      title={`${type}을 승인할까요?`}
      actions={
        <>
          <AdminButton variant="outline" onClick={onClose}>
            취소
          </AdminButton>
          <AdminButton disabled={pending} onClick={onApprove}>
            승인
          </AdminButton>
        </>
      }
    >
      <p>
        <b className="text-ink">{claim.orderNo}</b> {type}을 승인합니다.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-[18px]">
        {isReturn ? (
          <li>
            {claim.paymentMethod === "CARD"
              ? `${amount}을 카드 결제 취소로 자동 환불합니다.`
              : `${amount}은 [환불 대기]에 올라갑니다. 고객이 입력한 계좌로 이체한 뒤 환불 완료해 주세요.`}
          </li>
        ) : (
          <li>
            같은 상품을 고객에게 새로 보내 주세요.
            <small className="block text-xs text-admin-muted">{itemsText(claim)}</small>
          </li>
        )}
        {stocked && (
          <li>
            {isReturn
              ? "재고 수량이 돌아온 수량만큼 늘어납니다."
              : "재고 수량은 그대로입니다. 돌아온 수량을 더하고 보낼 수량을 뺍니다."}
            {isReturn && <small className="block text-xs text-admin-muted">{stocked}</small>}
          </li>
        )}
        <li>되돌릴 수 없습니다.</li>
      </ul>
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}

// 거절 사유: 꼭 쓰고 500자까지 (서버 검사 문구와 같다)
export function checkRejectReason(reason: string) {
  if (!reason.trim()) return "거절 사유를 입력해 주세요.";
  if (reason.length > 500) return "거절 사유는 500자 이하입니다.";
  return undefined;
}

// [거절]: 사유가 고객 주문 상세에 보인다
export function RejectDialog({
  claim,
  pending,
  error,
  fieldError,
  onClose,
  onReject,
}: Props & { fieldError?: string; onReject: (reason: string) => void }) {
  const type = CLAIM_TYPE_LABEL[claim.claimType];
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string>();
  const shownError = reasonError ?? fieldError;

  const handleReject = () => {
    const found = checkRejectReason(reason);
    setReasonError(found);
    if (!found) onReject(reason.trim());
  };

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={`${type}을 거절할까요?`}
      actions={
        <>
          <AdminButton variant="outline" onClick={onClose}>
            취소
          </AdminButton>
          <AdminButton variant="danger" disabled={pending} onClick={handleReject}>
            거절
          </AdminButton>
        </>
      }
    >
      <p>
        <b className="text-ink">{claim.orderNo}</b> {type}을 거절합니다.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-[18px]">
        <li>환불·재고는 그대로입니다.</li>
        <li>되돌릴 수 없습니다.</li>
      </ul>
      <div className="mt-4 text-ink">
        <p className="mb-1 font-semibold">거절 사유</p>
        <AdminTextarea
          aria-label="거절 사유"
          className="h-[72px] resize-y"
          value={reason}
          aria-invalid={Boolean(shownError)}
          onChange={(event) => {
            setReason(event.target.value);
            setReasonError(undefined);
          }}
        />
        {shownError && <AdminFieldError>{shownError}</AdminFieldError>}
        <AdminHint>고객 주문 상세에 보입니다.</AdminHint>
      </div>
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}
