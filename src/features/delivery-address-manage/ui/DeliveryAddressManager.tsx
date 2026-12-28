"use client";

import { useState } from "react";
import {
  MAX_DELIVERY_ADDRESSES,
  useDeliveryAddresses,
  type DeliveryAddressDto,
} from "@/entities/delivery-address";
import { toApiError } from "@/shared/api";
import { cn, formatPhone, toast, useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, StatusView, storeButtonClass, StoreFieldMessage } from "@/shared/ui";
import { useMakeDefaultDeliveryAddress } from "../model/useDeliveryAddressMutations";
import AddressFormDialog from "./AddressFormDialog";
import DeleteAddressDialog from "./DeleteAddressDialog";

interface Props {
  // 등록 창의 받는 사람·휴대폰 번호 처음 값
  memberName: string;
  memberPhone: string;
}

// 줄 안 작은 버튼 (높이 32): 보조 회색, 수정 파랑, 삭제 빨강
const ROW_BUTTON = "h-8 rounded-[4px] border bg-white px-2.5 text-[13px] whitespace-nowrap";

type Opened =
  { kind: "create" } | { kind: "edit" | "delete"; target: DeliveryAddressDto.Summary } | null;

// 마이페이지 배송지 관리: 목록 + 기본 배송지로 설정 + 등록·수정·삭제 창
export default function DeliveryAddressManager({ memberName, memberPhone }: Props) {
  const { data: addresses, error, isPending, refetch } = useDeliveryAddresses();
  const redirecting = useRedirectWhenNotCustomer(error);
  const makeDefault = useMakeDefaultDeliveryAddress();
  const [opened, setOpened] = useState<Opened>(null);
  // 기본 배송지로 설정이 실패한 줄과 문구. 그 줄 아래에 둔다
  const [rowError, setRowError] = useState<{ id: number; message: string } | null>(null);

  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="배송지를 불러오지 못했습니다." onRetry={() => refetch()} />;

  const full = addresses.length >= MAX_DELIVERY_ADDRESSES;
  const close = () => setOpened(null);

  const setDefault = (id: number) => {
    setRowError(null);
    makeDefault.mutate(id, {
      onSuccess: () => toast("기본 배송지를 바꿨습니다."),
      onError: (failure) => setRowError({ id, message: toApiError(failure).message }),
    });
  };

  return (
    <>
      <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold">
        배송지 관리
        <small className="text-[13px] font-normal text-[#8a8a8a]">
          {addresses.length}/{MAX_DELIVERY_ADDRESSES}
        </small>
        <button
          type="button"
          disabled={full}
          onClick={() => setOpened({ kind: "create" })}
          className={cn(storeButtonClass({ size: "sm" }), "ml-auto h-[34px] px-3 text-[13px]")}
        >
          배송지 등록
        </button>
      </h2>
      {full && (
        <p className="mx-0.5 -mt-1 mb-3 text-xs leading-normal text-[#8a8a8a]">
          배송지는 20개까지 저장할 수 있습니다. 쓰지 않는 배송지를 삭제한 뒤 등록해 주세요.
        </p>
      )}

      {addresses.length === 0 ? (
        <div className="border-t-2 border-b border-t-black border-b-[#ebebeb] py-20 text-center text-[#666]">
          <p className="mb-2 text-base">저장한 배송지가 없습니다.</p>
          <p className="text-xs text-[#8a8a8a]">
            주문서에서 [배송지 목록에 저장]을 체크해도 여기에 저장됩니다.
          </p>
        </div>
      ) : (
        <ul className="border-t-2 border-black text-sm">
          {addresses.map((address) => (
            <li
              key={address.id}
              className="flex items-start gap-4 border-b border-[#ebebeb] px-1 py-[18px] leading-[1.7] max-sm:flex-col max-sm:gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <b className="flex items-center gap-1.5 text-[15px]">
                  {address.label}
                  {address.isDefault && (
                    <span className="inline-flex h-5 items-center rounded-[10px] bg-[#1a1b1f] px-1.5 text-[11px] font-semibold text-white">
                      기본
                    </span>
                  )}
                </b>
                <span className="block text-[#333] tabular-nums">
                  {address.recipientName} · {formatPhone(address.recipientPhone)}
                </span>
                <span className="block text-[#555]">
                  ({address.zipCode}) {address.address}, {address.addressDetail}
                </span>
                {rowError?.id === address.id && (
                  <StoreFieldMessage>{rowError.message}</StoreFieldMessage>
                )}
              </div>
              <div className="flex flex-none gap-1.5 max-sm:flex-wrap">
                {!address.isDefault && (
                  <button
                    type="button"
                    disabled={makeDefault.isPending}
                    onClick={() => setDefault(address.id)}
                    className={cn(ROW_BUTTON, "border-[#d0d0d0]")}
                  >
                    기본 배송지로 설정
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpened({ kind: "edit", target: address })}
                  className={cn(ROW_BUTTON, "border-[#2f6be0] text-[#2f6be0]")}
                >
                  수정
                </button>
                <button
                  type="button"
                  onClick={() => setOpened({ kind: "delete", target: address })}
                  className={cn(ROW_BUTTON, "border-[#c62f35] text-[#c62f35]")}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {opened?.kind === "create" && (
        <AddressFormDialog onClose={close} memberName={memberName} memberPhone={memberPhone} />
      )}
      {opened?.kind === "edit" && (
        <AddressFormDialog
          onClose={close}
          target={opened.target}
          memberName={memberName}
          memberPhone={memberPhone}
        />
      )}
      {opened?.kind === "delete" && <DeleteAddressDialog target={opened.target} onClose={close} />}
    </>
  );
}
