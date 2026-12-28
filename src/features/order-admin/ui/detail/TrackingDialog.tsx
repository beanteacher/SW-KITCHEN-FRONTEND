"use client";

import { useState } from "react";
import { COURIERS, type OrderDto } from "@/entities/order";
import { toApiError } from "@/shared/api";
import { toast } from "@/shared/lib";
import { Dialog } from "@/shared/ui";
import {
  AdminButton,
  AdminErrorNotice,
  AdminFieldError,
  AdminHint,
  AdminInput,
  AdminSelect,
} from "@/shared/ui/admin";
import { checkTracking, deliveryFailure, isModified } from "../../lib/orderFailure";
import type { OrderActions } from "../../model/useOrderActions";

interface Props {
  order: OrderDto.AdminDetail;
  actions: OrderActions;
  onClose: () => void;
  onModified: () => void;
}

type Errors = ReturnType<typeof checkTracking>;

const COURIER_OPTIONS = COURIERS.map((name) => ({ value: name, label: name }));

// [운송장 등록](배송 준비 완료 → 배송 중) / [운송장 변경](배송 중, 지금 값을 채워 둔다)
export default function TrackingDialog({ order, actions, onClose, onModified }: Props) {
  const change = order.status === "SHIPPING";
  const [courier, setCourier] = useState(order.courier ?? "");
  const [trackingNo, setTrackingNo] = useState(order.trackingNo ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const word = change ? "변경" : "등록";

  const handleSave = () => {
    const found = checkTracking(courier, trackingNo);
    setErrors(found);
    setError(null);
    if (found.courier || found.trackingNo) return;
    actions.tracking.mutate(
      { version: order.version, courier, trackingNo: trackingNo.trim() },
      {
        onSuccess: () => {
          onClose();
          toast(`운송장을 ${word}했습니다.`);
        },
        onError: (cause) => {
          const apiError = toApiError(cause);
          if (isModified(apiError)) return onModified();
          const fields: Errors = {};
          for (const { field, message } of apiError.fieldErrors) {
            if (field === "courier" || field === "trackingNo") fields[field] = message;
          }
          if (fields.courier || fields.trackingNo) return setErrors(fields);
          setError(deliveryFailure(apiError));
        },
      },
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`운송장 ${word}`}
      actions={
        <>
          <AdminButton variant="outline" onClick={onClose}>
            취소
          </AdminButton>
          <AdminButton disabled={actions.tracking.isPending} onClick={handleSave}>
            {word}
          </AdminButton>
        </>
      }
    >
      <div className="space-y-3 text-ink">
        <div>
          <p className="mb-1 font-semibold">택배사</p>
          <AdminSelect
            aria-label="택배사"
            placeholder="택배사 선택"
            options={COURIER_OPTIONS}
            value={courier || null}
            onChange={(value) => {
              setCourier(value);
              setErrors({ ...errors, courier: undefined });
            }}
          />
          {errors.courier && <AdminFieldError>{errors.courier}</AdminFieldError>}
        </div>
        <div>
          <p className="mb-1 font-semibold">운송장 번호</p>
          <AdminInput
            aria-label="운송장 번호"
            inputMode="numeric"
            maxLength={30}
            value={trackingNo}
            aria-invalid={Boolean(errors.trackingNo)}
            onChange={(event) => {
              setTrackingNo(event.target.value);
              setErrors({ ...errors, trackingNo: undefined });
            }}
          />
          {errors.trackingNo && <AdminFieldError>{errors.trackingNo}</AdminFieldError>}
        </div>
      </div>
      {change && order.escrow && (
        <AdminHint>
          구매안전서비스 주문입니다. 포트원 관리자 화면에서도 운송장을 변경해 주세요.
        </AdminHint>
      )}
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}
