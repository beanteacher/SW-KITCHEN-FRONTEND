"use client";

import { useState } from "react";
import type { DeliveryAddressDto } from "@/entities/delivery-address";
import { cn, formatPhone } from "@/shared/lib";
import { Dialog, storeButtonClass } from "@/shared/ui";

interface Props {
  addresses: DeliveryAddressDto.Summary[];
  // 지금 고른 배송지. 새로 입력 중이면 null
  currentId: number | null;
  onPick: (address: DeliveryAddressDto.Summary) => void;
  onNew: () => void;
  onClose: () => void;
}

// 배송지 변경 창: 저장한 배송지 중 하나를 고르거나 새 배송지 입력으로
export default function AddressChangeDialog({
  addresses,
  currentId,
  onPick,
  onNew,
  onClose,
}: Props) {
  const [selected, setSelected] = useState(currentId ?? addresses[0]?.id);
  const picked = addresses.find((address) => address.id === selected);

  return (
    <Dialog
      variant="store"
      wide
      open
      onClose={onClose}
      title="배송지 변경"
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
            disabled={!picked}
            onClick={() => picked && onPick(picked)}
            className={cn(storeButtonClass({ size: "sm" }), "px-6")}
          >
            이 배송지로 받기
          </button>
        </>
      }
    >
      <ul className="mt-1 max-h-[56vh] overflow-auto">
        {addresses.map((address) => (
          <li key={address.id} className="border-b border-[#f0f0f0]">
            <label className="flex cursor-pointer gap-3 px-1 py-3.5 leading-[1.6] hover:bg-[#fafafa]">
              <input
                type="radio"
                name="delivery-address"
                checked={selected === address.id}
                onChange={() => setSelected(address.id)}
                className="mt-[3px] size-[18px] flex-none accent-black"
              />
              <span className="min-w-0">
                <b className="flex items-center gap-1.5 text-black">
                  {address.label}
                  {address.isDefault && <DefaultBadge />}
                </b>
                <span className="block text-[13px] text-[#666]">
                  {address.recipientName} · {formatPhone(address.recipientPhone)}
                </span>
                <span className="block text-[13px] text-[#666]">
                  ({address.zipCode}) {address.address}, {address.addressDetail}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onNew}
        className="mt-3 h-10 rounded-[4px] border border-[#d0d0d0] bg-white px-3.5 text-[13px] whitespace-nowrap text-black"
      >
        새 배송지 입력
      </button>
    </Dialog>
  );
}

export function DefaultBadge() {
  return (
    <span className="inline-flex h-5 items-center rounded-[10px] bg-[#1a1b1f] px-1.5 text-[11px] font-semibold text-white">
      기본
    </span>
  );
}
