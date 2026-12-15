"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { OrderApi, orderKeys, type OrderDto } from "@/entities/order";
import { toApiError } from "@/shared/api";
import { cn, formatPrice, toast } from "@/shared/lib";
import { Dialog, storeButtonClass, StoreFieldMessage } from "@/shared/ui";
import {
  checkRefundAccount,
  refundAccountServerErrors,
  type RefundAccountErrors,
} from "../lib/refundAccount";
import RefundAccountFields from "./RefundAccountFields";

interface Props {
  order: Pick<
    OrderDto.Detail,
    "id" | "orderNo" | "version" | "status" | "paymentMethod" | "totalAmount"
  >;
  // 예금주 처음 값
  memberName: string;
  onClose: () => void;
}

// [주문 취소] 묻는 창. 계좌 입금으로 낸 주문은 환불 계좌를 받는다
export default function CancelOrderDialog({ order, memberName, onClose }: Props) {
  const queryClient = useQueryClient();
  const needsAccount =
    order.paymentMethod === "VIRTUAL_ACCOUNT" && order.status !== "AWAITING_DEPOSIT";
  const [account, setAccount] = useState({ bankCode: "", accountNo: "", holder: memberName });
  const [accountErrors, setAccountErrors] = useState<RefundAccountErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  // 그 사이 배송 준비가 끝났거나 다른 곳에서 바뀜
  const [blocked, setBlocked] = useState(false);
  const cancel = useMutation({
    mutationFn: (form: OrderDto.CancelForm) => OrderApi.cancel(order.id, form),
    onSuccess: (detail) => {
      queryClient.setQueryData(orderKeys.detail(order.id), detail);
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      onClose();
      toast("주문을 취소했습니다.");
    },
    onError: (error) => {
      const apiError = toApiError(error);
      if (apiError.code === "ORDER_NOT_CANCELABLE" || apiError.code === "ORDER_MODIFIED") {
        setBlocked(true);
        return;
      }
      if (apiError.code === "REFUND_ACCOUNT_REQUIRED") {
        setAccountErrors({ bankCode: "은행을 골라 주세요." });
        return;
      }
      const fields = refundAccountServerErrors(apiError.fieldErrors);
      if (Object.keys(fields).length > 0) {
        setAccountErrors(fields);
        return;
      }
      setFailure(
        apiError.code === "PAYMENT_GATEWAY_ERROR"
          ? "취소하지 못했습니다. 잠시 뒤 다시 시도해 주세요."
          : apiError.message,
      );
    },
  });

  const submit = () => {
    setFailure(null);
    if (needsAccount) {
      const errors = checkRefundAccount(account);
      setAccountErrors(errors);
      if (Object.keys(errors).length > 0) return;
    }
    cancel.mutate({
      version: order.version,
      ...(needsAccount && { refundAccount: { ...account, holder: account.holder.trim() } }),
    });
  };

  if (blocked)
    return (
      <Dialog
        variant="store"
        open
        onClose={() => {
          queryClient.invalidateQueries({ queryKey: orderKeys.all });
          onClose();
        }}
        title="취소 불가"
        titleClassName="text-danger"
        actions={
          <button
            type="button"
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: orderKeys.all });
              onClose();
            }}
            className={cn(storeButtonClass({ size: "sm" }), "px-6")}
          >
            확인
          </button>
        }
      >
        그 사이 배송 준비가 끝나 주문을 취소할 수 없습니다. 상품을 받은 뒤 반품·교환을 신청해
        주세요.
      </Dialog>
    );

  const amount = formatPrice(order.totalAmount);
  const lines =
    order.status === "AWAITING_DEPOSIT"
      ? ["입금 전이라 환불할 금액은 없습니다.", "입금 계좌가 닫혀 더 입금할 수 없습니다."]
      : needsAccount
        ? [
            <>
              입금한 {amount}은 아래 계좌로 <b className="text-black">3영업일 이내</b> 환불됩니다.
            </>,
            "취소하면 되돌릴 수 없습니다.",
          ]
        : [
            `결제한 ${amount}을 카드 결제 취소로 환불합니다.`,
            "취소하면 되돌릴 수 없습니다. 다시 사려면 새로 주문해 주세요.",
          ];

  return (
    <Dialog
      variant="store"
      wide={needsAccount}
      open
      onClose={onClose}
      title="주문을 취소할까요?"
      actions={
        <>
          <button
            type="button"
            onClick={onClose}
            className={cn(storeButtonClass({ variant: "line", size: "sm" }), "px-6")}
          >
            닫기
          </button>
          <button
            type="button"
            disabled={cancel.isPending}
            onClick={submit}
            className={cn(storeButtonClass({ variant: "danger", size: "sm" }), "px-6")}
          >
            주문 취소
          </button>
        </>
      }
    >
      <p>
        <b className="text-black">{order.orderNo}</b> 주문 전체를 취소합니다.
      </p>
      <ul className="mt-2 list-disc pl-[18px] leading-[1.7] break-keep">
        {lines.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ul>
      {needsAccount && (
        <div className="mt-4 border-t border-[#f0f0f0] pt-3.5">
          <span className="mb-1.5 block text-[13px] font-medium text-black">
            환불 계좌<span className="text-[#f31110]"> *</span>
          </span>
          <RefundAccountFields value={account} onChange={setAccount} errors={accountErrors} />
        </div>
      )}
      {failure && (
        <div className="mt-3">
          <StoreFieldMessage>{failure}</StoreFieldMessage>
        </div>
      )}
    </Dialog>
  );
}
