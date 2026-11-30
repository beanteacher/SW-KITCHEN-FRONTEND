"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import {
  type EstimateDto,
  EstimateStatusBadge,
  estimateName,
  RequestSheet,
} from "@/entities/estimate";
import { AdminButton, AdminPageHeader, AdminTextarea, adminButtonClass } from "@/shared/ui/admin";
import { toWriteFormValues } from "../lib/writeFormValues";
import type { RenderProductPicker } from "../model/productPicker";
import { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";
import ItemsSection from "./ItemsSection";
import SiteSection from "./SiteSection";
import WriteSection from "./WriteSection";

// 주문 완료·취소된 견적은 같은 화면을 읽기만 한다
const READ_ONLY: EstimateDto.Status[] = ["ORDERED", "CANCELED"];

// 담당자 배정 상태는 견적 요청 화면의 [담당자 배정] 탭에서, 견적 완료부터는 견적서 화면에서 온다
export const listHrefOf = (status: EstimateDto.Status) =>
  status === "ASSIGNED" ? "/admin/estimate/request?tab=assigned" : "/admin/estimate";

interface Props {
  detail: EstimateDto.AdminDetail;
  renderProductPicker: RenderProductPicker;
}

// 견적서 작성: 위 요청서(읽기만), 아래 현장 확인 정보 · 담당자 의견, 맨 아래 고정 줄
export default function EstimateWriteForm({ detail, renderProductPicker }: Props) {
  const readOnly = READ_ONLY.includes(detail.status);
  const first = detail.estimate === null;
  const form = useForm<EstimateWriteSchema.FormValues>({
    resolver: zodResolver(EstimateWriteSchema.FormSchema),
    defaultValues: toWriteFormValues(detail.request, detail.estimate),
  });
  const name = estimateName(detail.request.storeName, detail.customerName);
  const listHref = listHrefOf(detail.status);
  const comment = useWatch({ control: form.control, name: "staffComment" });

  const description = readOnly
    ? undefined
    : first
      ? "[견적 완료]를 누르기 전에는 고객에게 보이지 않고 저장되지 않습니다."
      : "고친 내용은 [다시 견적 완료]를 눌러야 고객에게 보입니다. 그 전까지 고객은 예전 견적서를 봅니다.";

  return (
    <FormProvider {...form}>
      {/* 저장은 [견적 완료]로만 한다. form 으로 감싸지 않아 입력칸에서 Enter 를 쳐도 보내지 않는다 */}
      <div>
        <AdminPageHeader
          title={`${name} 견적서 작성`}
          description={description}
          tight
          action={
            <div className="flex items-center gap-2">
              {detail.staffName && (
                <span className="text-xs text-admin-muted">담당 {detail.staffName}</span>
              )}
              <EstimateStatusBadge status={detail.status} variant="admin" />
            </div>
          }
        />

        <WriteSection title="요청서" note="고객이 보낸 그대로 · 고칠 수 없습니다">
          <RequestSheet
            estimateId={detail.id}
            customerName={detail.customerName}
            customerPhone={detail.customerPhone}
            sheet={detail.request}
          />
        </WriteSection>

        <SiteSection request={detail.request} readOnly={readOnly} />

        <ItemsSection readOnly={readOnly} renderProductPicker={renderProductPicker} />

        <WriteSection title="담당자 의견">
          {readOnly ? (
            <p className="min-h-12 border border-admin-line bg-white px-3 py-2 leading-[1.6] whitespace-pre-wrap">
              {comment || <span className="text-admin-muted">-</span>}
            </p>
          ) : (
            <AdminTextarea
              aria-label="담당자 의견"
              maxLength={2000}
              className="h-[90px] resize-y leading-[1.6]"
              {...form.register("staffComment")}
            />
          )}
        </WriteSection>

        <div className="sticky bottom-0 z-[5] -mx-6 mt-7 -mb-[60px] flex items-center justify-between border-t border-admin-line bg-white px-6 py-3 shadow-[0_-2px_8px_rgba(0,0,0,.05)]">
          <div className="flex gap-1.5">
            <Link href={listHref} className={adminButtonClass({ variant: "outline" })}>
              ← 목록
            </Link>
            {!readOnly && (
              <AdminButton variant="dangerOutline" disabled>
                견적 취소
              </AdminButton>
            )}
          </div>
          {!readOnly && (
            <AdminButton className="h-9 min-w-[100px]" disabled>
              {first ? "견적 완료" : "다시 견적 완료"}
            </AdminButton>
          )}
        </div>
      </div>
    </FormProvider>
  );
}
