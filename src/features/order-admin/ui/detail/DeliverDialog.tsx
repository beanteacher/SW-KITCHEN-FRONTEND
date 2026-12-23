"use client";

import { useState } from "react";
import type { OrderDto } from "@/entities/order";
import { toApiError } from "@/shared/api";
import { toast } from "@/shared/lib";
import { Dialog } from "@/shared/ui";
import { AdminButton, AdminErrorNotice } from "@/shared/ui/admin";
import { deliveryFailure, isModified } from "../../lib/orderFailure";
import type { OrderActions } from "../../model/useOrderActions";

interface Props {
  order: OrderDto.AdminDetail;
  actions: OrderActions;
  onClose: () => void;
  onModified: () => void;
}

// [배송 완료]: 되돌릴 수 없고 고객 반품·교환 기간이 이때 시작돼 묻는다
export default function DeliverDialog({ order, actions, onClose, onModified }: Props) {
  const [error, setError] = useState<string | null>(null);

  const handleDeliver = () => {
    setError(null);
    actions.deliver.mutate(order.version, {
      onSuccess: () => {
        onClose();
        toast("배송 완료로 바꿨습니다.");
      },
      onError: (cause) => {
        const apiError = toApiError(cause);
        if (isModified(apiError)) return onModified();
        setError(deliveryFailure(apiError));
      },
    });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="배송 완료로 바꿀까요?"
      actions={
        <>
          <AdminButton variant="outline" onClick={onClose}>
            취소
          </AdminButton>
          <AdminButton disabled={actions.deliver.isPending} onClick={handleDeliver}>
            배송 완료
          </AdminButton>
        </>
      }
    >
      <p>
        <b className="text-ink">{order.orderNo}</b> 주문을 배송 완료로 바꿉니다.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-[18px]">
        <li>되돌릴 수 없습니다.</li>
        <li>
          고객 반품·교환 신청 기간이 오늘부터 시작됩니다. 단순 변심 7일, 불량·파손·오배송
          3개월입니다.
        </li>
      </ul>
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}
