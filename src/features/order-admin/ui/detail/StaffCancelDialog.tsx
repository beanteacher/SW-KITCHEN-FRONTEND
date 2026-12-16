"use client";

import { useState } from "react";
import { estimateName } from "@/entities/estimate";
import {
  BANKS,
  checkRefundAccount,
  type OrderDto,
  refundAccountServerErrors,
  type RefundAccountErrors,
} from "@/entities/order";
import { toApiError } from "@/shared/api";
import { formatNumber, toast } from "@/shared/lib";
import { Dialog } from "@/shared/ui";
import {
  AdminButton,
  AdminErrorNotice,
  AdminFieldError,
  AdminHint,
  AdminInput,
  AdminSelect,
  AdminTextarea,
} from "@/shared/ui/admin";
import { checkCancelReason, isGatewayError, isModified } from "../../lib/orderFailure";
import type { OrderActions } from "../../model/useOrderActions";

interface Props {
  order: OrderDto.AdminDetail;
  actions: OrderActions;
  onClose: () => void;
  onModified: () => void;
}

const BANK_OPTIONS = BANKS.map((bank) => ({ value: bank.code, label: bank.name }));

// 직원 [주문 취소]: 되돌릴 수 없고 돈이 움직여 환불·재고·견적 결과를 점 목록으로 보이고 사유를 받는다
// 계좌 입금으로 낸 주문은 고객에게 전화로 받은 환불 계좌를 넣는다
export default function StaffCancelDialog({ order, actions, onClose, onModified }: Props) {
  const awaiting = order.status === "AWAITING_DEPOSIT";
  const needsAccount = order.paymentMethod === "VIRTUAL_ACCOUNT" && !awaiting;
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string>();
  const [account, setAccount] = useState<OrderDto.RefundAccount>({
    bankCode: "",
    accountNo: "",
    holder: order.ordererName,
  });
  const [accountErrors, setAccountErrors] = useState<RefundAccountErrors>({});
  const [error, setError] = useState<string | null>(null);
  const stocked = order.items.filter(
    (item) => item.itemType === "STOCK" || item.itemType === "USED",
  );
  const amount = formatNumber(order.totalAmount - order.refundedAmount);

  const setAccountField = (patch: Partial<OrderDto.RefundAccount>) => {
    setAccount({ ...account, ...patch });
    const cleared = { ...accountErrors };
    for (const key of Object.keys(patch)) delete cleared[key as keyof RefundAccountErrors];
    setAccountErrors(cleared);
  };

  const handleCancel = () => {
    const foundReason = checkCancelReason(reason);
    const foundAccount = needsAccount ? checkRefundAccount(account) : {};
    setReasonError(foundReason);
    setAccountErrors(foundAccount);
    setError(null);
    if (foundReason || Object.keys(foundAccount).length > 0) return;
    actions.cancel.mutate(
      {
        version: order.version,
        reason: reason.trim(),
        refundAccount: needsAccount ? { ...account, holder: account.holder.trim() } : undefined,
      },
      {
        onSuccess: () => {
          onClose();
          toast("주문을 취소했습니다.");
        },
        onError: (cause) => {
          const apiError = toApiError(cause);
          if (isModified(apiError)) return onModified();
          if (isGatewayError(apiError)) {
            return setError("취소하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
          }
          const reasonField = apiError.fieldErrors.find((field) => field.field === "reason");
          const accountFields = refundAccountServerErrors(apiError.fieldErrors);
          if (reasonField || Object.keys(accountFields).length > 0) {
            setReasonError(reasonField?.message);
            return setAccountErrors(accountFields);
          }
          setError(apiError.message);
        },
      },
    );
  };

  const refundLine = awaiting
    ? "입금 전이라 환불할 금액은 없습니다. 입금 계좌가 닫혀 고객이 더 입금할 수 없습니다."
    : order.paymentMethod === "CARD"
      ? `결제한 ${amount}원을 카드 결제 취소로 자동 환불합니다.`
      : `입금한 ${amount}원은 [환불 대기]에 올라갑니다. 아래 계좌로 이체한 뒤 환불 완료해 주세요.`;

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title="주문을 취소할까요?"
      actions={
        <>
          <AdminButton variant="outline" onClick={onClose}>
            닫기
          </AdminButton>
          <AdminButton variant="danger" disabled={actions.cancel.isPending} onClick={handleCancel}>
            주문 취소
          </AdminButton>
        </>
      }
    >
      <p>
        <b className="text-ink">{order.orderNo}</b> 주문 전체를 취소합니다.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-[18px]">
        <li>{refundLine}</li>
        {stocked.length > 0 && (
          <li>
            재고품·중고품은 다른 고객이 살 수 있게 됩니다.
            <small className="block text-xs text-admin-muted">
              {stocked.map((item) => `${item.itemName} ${item.quantity}개`).join(" · ")}
            </small>
          </li>
        )}
        {order.estimateName && (
          <li>
            {estimateName(order.estimateName.storeName, order.estimateName.customerName)} 견적도
            취소됩니다.
          </li>
        )}
        <li>취소한 주문은 되돌릴 수 없습니다.</li>
      </ul>

      <div className="mt-4 text-ink">
        <p className="mb-1 font-semibold">취소 사유</p>
        <AdminTextarea
          aria-label="취소 사유"
          className="h-[72px] resize-y"
          value={reason}
          aria-invalid={Boolean(reasonError)}
          onChange={(event) => {
            setReason(event.target.value);
            setReasonError(undefined);
          }}
        />
        {reasonError && <AdminFieldError>{reasonError}</AdminFieldError>}
        <AdminHint>고객 주문 상세에 보입니다.</AdminHint>
      </div>

      {needsAccount && (
        <div className="mt-4 text-ink">
          <p className="mb-1 font-semibold">환불 계좌</p>
          <AdminSelect
            aria-label="은행"
            placeholder="은행 선택"
            className="w-40"
            options={BANK_OPTIONS}
            value={account.bankCode || null}
            aria-invalid={Boolean(accountErrors.bankCode)}
            onChange={(bankCode) => setAccountField({ bankCode })}
          />
          {accountErrors.bankCode && <AdminFieldError>{accountErrors.bankCode}</AdminFieldError>}
          <div className="mt-1.5 flex gap-1.5">
            <AdminInput
              aria-label="계좌 번호"
              inputMode="numeric"
              maxLength={20}
              placeholder="계좌 번호 (숫자만)"
              value={account.accountNo}
              aria-invalid={Boolean(accountErrors.accountNo)}
              onChange={(event) =>
                setAccountField({ accountNo: event.target.value.replace(/\D/g, "") })
              }
            />
            <AdminInput
              aria-label="예금주"
              maxLength={20}
              className="w-[120px] flex-none"
              value={account.holder}
              aria-invalid={Boolean(accountErrors.holder)}
              onChange={(event) => setAccountField({ holder: event.target.value })}
            />
          </div>
          {(accountErrors.accountNo ?? accountErrors.holder) && (
            <AdminFieldError>{accountErrors.accountNo ?? accountErrors.holder}</AdminFieldError>
          )}
          <AdminHint>고객에게 전화로 받은 계좌를 넣어 주세요.</AdminHint>
        </div>
      )}
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}
