"use client";

import { cn, toast } from "@/shared/lib";
import { Dialog, storeButtonClass, StoreFieldMessage } from "@/shared/ui";
import { useCancelEstimate } from "../model/useCancelEstimate";

interface Props {
  open: boolean;
  onClose: () => void;
  estimateId: number;
  name: string;
  // 견적서에 재고품·중고품이 있으면 다른 고객이 살 수 있게 된다고 알린다
  holdsStock: boolean;
}

export default function CancelDialog({ open, onClose, estimateId, name, holdsStock }: Props) {
  const cancel = useCancelEstimate(estimateId);

  const close = () => {
    cancel.reset();
    onClose();
  };

  return (
    <Dialog
      variant="store"
      open={open}
      onClose={close}
      title="견적을 취소할까요?"
      actions={
        <>
          <button
            type="button"
            onClick={close}
            className={cn(storeButtonClass({ variant: "line", size: "sm" }), "px-6")}
          >
            닫기
          </button>
          <button
            type="button"
            disabled={cancel.isPending}
            onClick={() =>
              cancel.mutate(undefined, {
                onSuccess: () => {
                  close();
                  toast("견적을 취소했습니다.");
                },
              })
            }
            className={cn(storeButtonClass({ variant: "danger", size: "sm" }), "px-6")}
          >
            견적 취소
          </button>
        </>
      }
    >
      <p className="mb-2">
        <b className="text-black">{name}</b> 견적을 취소합니다.
      </p>
      <ul className="list-disc space-y-1 pl-[18px] break-keep">
        <li>취소한 견적은 다시 열 수 없습니다.</li>
        {holdsStock && <li>견적서에 담긴 재고품·중고품은 다른 고객이 구매할 수 있게 됩니다.</li>}
      </ul>
      {cancel.isError && (
        <div className="mt-3">
          <StoreFieldMessage>
            견적을 취소하지 못했습니다. 화면을 새로 고쳐 상태를 확인해 주세요.
          </StoreFieldMessage>
        </div>
      )}
    </Dialog>
  );
}
