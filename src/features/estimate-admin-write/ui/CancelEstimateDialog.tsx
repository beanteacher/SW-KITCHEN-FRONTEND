"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toApiError } from "@/shared/api";
import { toast } from "@/shared/lib";
import { Dialog } from "@/shared/ui";
import { AdminButton, AdminErrorNotice } from "@/shared/ui/admin";
import { useAdminCancelEstimate } from "../model/useAdminCancelEstimate";

interface Props {
  open: boolean;
  onClose: () => void;
  estimateId: number;
  name: string;
  // 잡아 둔 재고품·중고품 ("스텐 작업대 1개 · 상부선반 2개"). 없으면 그 줄을 뺀다
  reserved: string;
}

// 되돌릴 수 없어 묻는다. 취소하면 견적서 화면 [취소] 탭으로 간다
export default function CancelEstimateDialog({ open, onClose, estimateId, name, reserved }: Props) {
  const router = useRouter();
  const cancel = useAdminCancelEstimate(estimateId);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setError(null);
    onClose();
  };

  const handleCancel = () => {
    setError(null);
    cancel.mutate(undefined, {
      onSuccess: () => {
        toast("견적을 취소했습니다.");
        router.push("/admin/estimate?tab=canceled");
      },
      onError: (cause) => setError(`견적을 취소하지 못했습니다. ${toApiError(cause).message}`),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="견적을 취소할까요?"
      actions={
        <>
          <AdminButton variant="outline" onClick={close}>
            닫기
          </AdminButton>
          <AdminButton variant="danger" disabled={cancel.isPending} onClick={handleCancel}>
            견적 취소
          </AdminButton>
        </>
      }
    >
      <p>
        <b className="text-ink">{name}</b> 견적을 취소합니다.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-[18px]">
        <li>취소한 견적은 다시 열 수 없습니다.</li>
        {reserved && (
          <li>
            잡아 둔 재고품·중고품은 다른 고객이 살 수 있게 됩니다.
            <small className="block text-xs text-admin-muted">{reserved}</small>
          </li>
        )}
        <li>고객 화면에도 취소로 보입니다.</li>
      </ul>
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}
