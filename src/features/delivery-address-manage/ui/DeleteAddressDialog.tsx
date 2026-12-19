"use client";

import type { DeliveryAddressDto } from "@/entities/delivery-address";
import { toApiError } from "@/shared/api";
import { cn, toast } from "@/shared/lib";
import { Dialog, storeButtonClass, StoreFieldMessage } from "@/shared/ui";
import { useRemoveDeliveryAddress } from "../model/useDeliveryAddressMutations";

interface Props {
  target: DeliveryAddressDto.Summary;
  onClose: () => void;
}

// 배송지 삭제 묻는 창. 기본 배송지면 다음 주문서가 빈칸에서 시작한다는 줄을 더한다
export default function DeleteAddressDialog({ target, onClose }: Props) {
  const remove = useRemoveDeliveryAddress();

  return (
    <Dialog
      variant="store"
      open
      onClose={onClose}
      title="배송지를 삭제할까요?"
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
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(target.id, {
                onSuccess: () => {
                  onClose();
                  toast("배송지를 삭제했습니다.");
                },
              })
            }
            className={cn(storeButtonClass({ variant: "danger", size: "sm" }), "px-6")}
          >
            삭제
          </button>
        </>
      }
    >
      <p>
        <b className="text-black">{target.label}</b> 배송지를 삭제합니다.
      </p>
      <ul className="mt-2 list-disc pl-[18px] leading-[1.7] break-keep">
        {target.isDefault && (
          <li>기본 배송지가 없어집니다. 다음 주문서의 배송지는 빈칸에서 시작합니다.</li>
        )}
        <li>지난 주문의 배송지는 바뀌지 않습니다.</li>
      </ul>
      {remove.error && <StoreFieldMessage>{toApiError(remove.error).message}</StoreFieldMessage>}
    </Dialog>
  );
}
