"use client";

import { useState } from "react";
import { FormProvider } from "react-hook-form";
import type { ProductDto } from "@/entities/product";
import { AlertDialog } from "@/shared/ui";
import { AdminActionBar, AdminButton, AdminErrorNotice, AdminPageHeader } from "@/shared/ui/admin";
import { useProductFormActions } from "../model/useProductFormActions";
import BasicInfoSection from "./BasicInfoSection";
import DescriptionSection from "./DescriptionSection";
import ImageSection from "./ImageSection";
import OptionSection from "./OptionSection";
import ReservationPanel, { type ReservationTarget } from "./ReservationPanel";
import SpecSection from "./SpecSection";

interface Props {
  // 있으면 수정 화면
  product?: ProductDto.AdminDetail;
}

export default function ProductForm({ product: initialProduct }: Props) {
  const {
    form,
    formKey,
    product,
    isEdit,
    originalSalesType,
    hasReserved,
    alert,
    leaveOpen,
    errorCount,
    isUploading,
    isSaving,
    handleSave,
    handleReload,
    handleLeave,
    handleConfirmLeave,
    handleCancelLeave,
  } = useProductFormActions(initialProduct);
  const [reservationTarget, setReservationTarget] = useState<ReservationTarget | null>(null);

  return (
    <FormProvider {...form}>
      {/* 저장은 [저장] 버튼으로만 한다. 제출 버튼이 없어 입력칸에서 Enter 를 쳐도 저장되지 않는다 */}
      <form noValidate>
        <AdminPageHeader
          title={isEdit ? "제품 수정" : "제품 등록"}
          sub={product ? `#${product.id}` : undefined}
          tight
        />
        {alert && (
          <AdminErrorNotice
            className="mt-4"
            action={
              alert.reload && (
                <AdminButton size="compact" variant="outline" onClick={handleReload}>
                  다시 불러오기
                </AdminButton>
              )
            }
          >
            {alert.message}
          </AdminErrorNotice>
        )}
        <div key={formKey}>
          <BasicInfoSection originalSalesType={originalSalesType} hasReserved={hasReserved} />
          <SpecSection />
          <OptionSection
            isEdit={isEdit}
            onShowReservations={(optionId, productCode) =>
              setReservationTarget({
                optionId,
                productCode,
                productName: form.getValues("name"),
              })
            }
          />
          <ImageSection />
          <DescriptionSection />
        </div>
        <AdminActionBar
          className="mt-7"
          left={
            <AdminButton variant="outline" onClick={handleLeave}>
              ← 목록
            </AdminButton>
          }
          right={
            <>
              {errorCount > 0 ? (
                <span className="text-admin-error">입력값을 확인해 주세요 ({errorCount}곳)</span>
              ) : (
                isUploading && <span className="text-admin-muted">이미지를 올리는 중…</span>
              )}
              <AdminButton disabled={isUploading || isSaving} onClick={handleSave}>
                {isEdit ? "저장" : "등록"}
              </AdminButton>
            </>
          }
        />
      </form>
      <ReservationPanel target={reservationTarget} onClose={() => setReservationTarget(null)} />
      <AlertDialog
        open={leaveOpen}
        kind="confirm"
        title="저장하지 않고 나갈까요?"
        confirmLabel="나가기"
        onClose={handleCancelLeave}
        onConfirm={handleConfirmLeave}
      >
        저장하지 않은 내용은 사라집니다.
      </AlertDialog>
    </FormProvider>
  );
}
