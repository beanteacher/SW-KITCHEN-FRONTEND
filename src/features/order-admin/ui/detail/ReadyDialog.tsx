"use client";

import { useState } from "react";
import { type OrderDto } from "@/entities/order";
import { toApiError } from "@/shared/api";
import { toast } from "@/shared/lib";
import { Dialog } from "@/shared/ui";
import { AdminButton, AdminErrorNotice, AdminHint, AdminSegment } from "@/shared/ui/admin";
import { isModified } from "../../lib/orderFailure";
import type { OrderActions } from "../../model/useOrderActions";

interface Props {
  order: OrderDto.AdminDetail;
  actions: OrderActions;
  onClose: () => void;
  // 다른 사람이 먼저 바꿈: 창을 닫고 주문 상품 위에 안내
  onModified: () => void;
}

// [배송 준비 완료]: 배송 방법을 고르는 창이 곧 확인이다. 견적 주문은 직접 배달만
export default function ReadyDialog({ order, actions, onClose, onModified }: Props) {
  const estimate = order.orderType === "ESTIMATE";
  const [method, setMethod] = useState<OrderDto.DeliveryMethod>("DIRECT");
  const [error, setError] = useState<string | null>(null);

  const handleReady = () => {
    setError(null);
    actions.ready.mutate(
      { version: order.version, deliveryMethod: method },
      {
        onSuccess: () => {
          onClose();
          toast("배송 준비 완료로 바꿨습니다.");
        },
        onError: (cause) => {
          const apiError = toApiError(cause);
          if (isModified(apiError)) return onModified();
          setError(apiError.fieldErrors[0]?.message ?? apiError.message);
        },
      },
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="배송 준비 완료"
      actions={
        <>
          <AdminButton variant="outline" onClick={onClose}>
            취소
          </AdminButton>
          <AdminButton disabled={actions.ready.isPending} onClick={handleReady}>
            배송 준비 완료
          </AdminButton>
        </>
      }
    >
      <p>
        <b className="text-ink">{order.orderNo}</b> 주문의 배송 방법을 골라 주세요.
      </p>
      <div className="mt-3">
        <AdminSegment
          aria-label="배송 방법"
          options={[
            { value: "DIRECT", label: "직접 배달" },
            { value: "PARCEL", label: "택배", disabled: estimate },
          ]}
          value={method}
          onChange={setMethod}
        />
        {estimate && <AdminHint>견적 주문은 직접 배달합니다.</AdminHint>}
      </div>
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}
