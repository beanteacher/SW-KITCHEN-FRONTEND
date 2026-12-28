"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import type { DeliveryAddressDto } from "@/entities/delivery-address";
import { ApiError, toApiError } from "@/shared/api";
import { applyServerFieldErrors, cn, openPostcode, toast } from "@/shared/lib";
import { Dialog, storeButtonClass, StoreFieldMessage, storeFormInputClass } from "@/shared/ui";
import { DeliveryAddressSchema } from "../model/schema/deliveryAddressSchema";
import {
  useCreateDeliveryAddress,
  useUpdateDeliveryAddress,
} from "../model/useDeliveryAddressMutations";

type FormValues = DeliveryAddressSchema.FormValues;

interface Props {
  onClose: () => void;
  // 고칠 배송지. 없으면 등록 창이다
  target?: DeliveryAddressDto.Summary;
  // 등록 창의 받는 사람·휴대폰 번호는 회원 이름·번호로 채워 둔다
  memberName: string;
  memberPhone: string;
}

// 배송지 등록·수정 창. 열 때마다 새로 그려 칸을 처음 값으로 둔다
export default function AddressFormDialog({ onClose, target, memberName, memberPhone }: Props) {
  const create = useCreateDeliveryAddress();
  const update = useUpdateDeliveryAddress();
  // 칸 하나의 오류가 아닌 실패 (20개가 찬 채 등록 등). 버튼 위에 둔다
  const [failure, setFailure] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(DeliveryAddressSchema.FormSchema),
    defaultValues: target
      ? { ...target, isDefault: false }
      : {
          label: "",
          recipientName: memberName,
          recipientPhone: memberPhone,
          zipCode: "",
          address: "",
          addressDetail: "",
          isDefault: false,
        },
  });

  const findAddress = () =>
    openPostcode((result) => {
      const options = { shouldDirty: true, shouldValidate: true };
      setValue("zipCode", result.zonecode, options);
      setValue(
        "address",
        result.userSelectedType === "J" ? result.jibunAddress : result.roadAddress,
        options,
      );
      setFocus("addressDetail");
    }).catch(() =>
      setError("zipCode", { message: "주소 검색을 열지 못했습니다. 잠시 뒤 다시 시도해 주세요." }),
    );

  const onError = (error: unknown) => {
    if (applyServerFieldErrors(error, setError) > 0) return;
    if (error instanceof ApiError && error.code === "ADDRESS_LIMIT_EXCEEDED") {
      setFailure("배송지는 20개까지 저장할 수 있습니다.");
      return;
    }
    setFailure(toApiError(error).message);
  };

  const save = handleSubmit(({ isDefault, ...values }) => {
    setFailure(null);
    const done = (message: string) => () => {
      onClose();
      toast(message);
    };
    if (target) {
      update.mutate(
        { id: target.id, data: values },
        { onSuccess: done("배송지를 수정했습니다."), onError },
      );
      return;
    }
    create.mutate({ ...values, isDefault }, { onSuccess: done("배송지를 등록했습니다."), onError });
  });

  const pending = create.isPending || update.isPending;

  return (
    <Dialog
      variant="store"
      wide
      open
      onClose={onClose}
      title={target ? `${target.label} 배송지 수정` : "배송지 등록"}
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
            disabled={pending}
            onClick={save}
            className={cn(storeButtonClass({ size: "sm" }), "px-6")}
          >
            저장
          </button>
        </>
      }
    >
      <form onSubmit={save} noValidate className="flex flex-col text-black">
        <Label first>배송지 이름</Label>
        <input
          {...register("label")}
          maxLength={30}
          placeholder="예: 광주점, 본사"
          aria-label="배송지 이름"
          className={storeFormInputClass(Boolean(errors.label))}
        />
        {errors.label && <StoreFieldMessage>{errors.label.message}</StoreFieldMessage>}

        <Label>받는 사람</Label>
        <input
          {...register("recipientName")}
          maxLength={20}
          aria-label="받는 사람"
          className={storeFormInputClass(Boolean(errors.recipientName))}
        />
        {errors.recipientName && (
          <StoreFieldMessage>{errors.recipientName.message}</StoreFieldMessage>
        )}

        <Label>휴대폰 번호</Label>
        <input
          {...register("recipientPhone")}
          inputMode="numeric"
          maxLength={11}
          aria-label="휴대폰 번호"
          className={storeFormInputClass(Boolean(errors.recipientPhone))}
        />
        {errors.recipientPhone && (
          <StoreFieldMessage>{errors.recipientPhone.message}</StoreFieldMessage>
        )}

        <Label>주소</Label>
        <div className="flex items-center gap-2">
          <input
            {...register("zipCode")}
            readOnly
            placeholder="우편번호"
            aria-label="우편번호"
            className={storeFormInputClass(Boolean(errors.zipCode), "w-[140px]")}
          />
          <button
            type="button"
            onClick={findAddress}
            className="h-10 rounded-[4px] border border-[#d0d0d0] bg-white px-2.5 text-[13px] whitespace-nowrap"
          >
            주소 검색
          </button>
        </div>
        <input
          {...register("address")}
          readOnly
          placeholder="주소 검색으로 입력됩니다"
          aria-label="주소"
          className={cn(storeFormInputClass(Boolean(errors.zipCode)), "mt-2")}
        />
        <input
          {...register("addressDetail")}
          maxLength={50}
          placeholder="상세 주소 (건물명, 동·호수)"
          aria-label="상세 주소"
          className={cn(storeFormInputClass(Boolean(errors.addressDetail)), "mt-2")}
        />
        {(errors.zipCode || errors.addressDetail) && (
          <StoreFieldMessage>
            {errors.zipCode?.message ?? errors.addressDetail?.message}
          </StoreFieldMessage>
        )}

        {target ? (
          <p className="mx-0.5 mt-1.5 text-xs leading-normal text-[#8a8a8a]">
            고쳐도 지난 주문의 배송지는 바뀌지 않습니다.
          </p>
        ) : (
          <label className="mt-3.5 inline-flex cursor-pointer items-center gap-2 self-start text-sm text-[#222]">
            <input
              type="checkbox"
              {...register("isDefault")}
              className="size-[18px] accent-black"
            />
            기본 배송지로 설정
          </label>
        )}
        {failure && (
          <p role="alert" className="mt-4 text-[13px] text-store-danger">
            {failure}
          </p>
        )}
      </form>
    </Dialog>
  );
}

// 칸 이름 13px + 빨간 * (모두 필수)
function Label({ first, children }: { first?: boolean; children: ReactNode }) {
  return (
    <span className={cn("mb-1.5 text-[13px] font-medium", first ? "mt-0" : "mt-3.5")}>
      {children}
      <span className="text-[#f31110]"> *</span>
    </span>
  );
}
