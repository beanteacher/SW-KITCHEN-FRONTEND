"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { Dialog } from "@/shared/ui";
import { AdminButton, AdminDigitsInput, AdminFieldError, AdminInput } from "@/shared/ui/admin";
import { newLineKey } from "../lib/writeFormValues";
import { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";

const FORM_ID = "custom-item-form";

type ItemValues = EstimateWriteSchema.ItemValues;

const EMPTY: ItemValues = {
  key: "",
  itemType: "CUSTOM",
  itemName: "",
  spec: "",
  productCode: null,
  quantity: "1",
  unitPrice: "",
  visibleQty: null,
};

function Row({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="mb-3 text-ink">
      <p className="mb-1 text-xs font-semibold text-admin-text">{label}</p>
      {children}
      {error && <AdminFieldError>{error}</AdminFieldError>}
    </div>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  onAdd: (item: ItemValues) => void;
}

// 가운데 창: 품명 · 규격 · 수량 · 단가(모두 필수). [추가]하면 품목 맨 아래에 한 줄 들어간다
export default function CustomItemDialog({ open, onClose, onAdd }: Props) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ItemValues>({
    resolver: zodResolver(EstimateWriteSchema.ItemSchema),
    defaultValues: EMPTY,
  });

  const close = () => {
    reset(EMPTY);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="직접 입력 (주문제작)"
      actions={
        <>
          <AdminButton variant="outline" onClick={close}>
            취소
          </AdminButton>
          <AdminButton type="submit" form={FORM_ID}>
            추가
          </AdminButton>
        </>
      }
    >
      <p className="mb-3">
        제품으로 등록하지 않은 물건입니다. 견적서에 &quot;(주문제작)&quot;으로 표시되고, 고객은 견적
        요청 때 취소·반품 제한에 동의했습니다.
      </p>
      <form
        id={FORM_ID}
        noValidate
        onSubmit={handleSubmit((values) => {
          onAdd({
            ...values,
            key: newLineKey(),
            itemName: values.itemName.trim(),
            spec: values.spec.trim(),
          });
          reset(EMPTY);
        })}
      >
        <Row label="품명" error={errors.itemName?.message}>
          <AdminInput
            {...register("itemName")}
            maxLength={100}
            placeholder="예: 맞춤 싱크대"
            aria-label="품명"
            aria-invalid={Boolean(errors.itemName)}
          />
        </Row>
        <Row label="규격" error={errors.spec?.message}>
          <AdminInput
            {...register("spec")}
            maxLength={50}
            placeholder="예: 2400*700*850 또는 모델명"
            aria-label="규격"
            aria-invalid={Boolean(errors.spec)}
          />
        </Row>
        <div className="flex gap-2.5">
          <div className="w-[100px]">
            <Row label="수량" error={errors.quantity?.message}>
              <Controller
                control={control}
                name="quantity"
                render={({ field, fieldState }) => (
                  <AdminDigitsInput
                    {...field}
                    maxLength={3}
                    aria-label="수량"
                    aria-invalid={Boolean(fieldState.error)}
                  />
                )}
              />
            </Row>
          </div>
          <div className="flex-1">
            <Row label="단가 (원)" error={errors.unitPrice?.message}>
              <Controller
                control={control}
                name="unitPrice"
                render={({ field, fieldState }) => (
                  <AdminDigitsInput
                    {...field}
                    money
                    maxLength={11}
                    placeholder="배송·설치 포함"
                    aria-label="단가"
                    aria-invalid={Boolean(fieldState.error)}
                  />
                )}
              />
            </Row>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
