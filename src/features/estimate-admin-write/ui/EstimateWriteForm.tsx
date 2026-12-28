"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import {
  type EstimateDto,
  estimateKeys,
  EstimateStatusBadge,
  estimateName,
  RequestSheet,
} from "@/entities/estimate";
import { toApiError } from "@/shared/api";
import { applyServerFieldErrors, useLeaveGuard } from "@/shared/lib";
import { AlertDialog } from "@/shared/ui";
import {
  AdminButton,
  adminButtonClass,
  AdminErrorNotice,
  AdminPageHeader,
  AdminSection,
  AdminTextarea,
} from "@/shared/ui/admin";
import { basedOnOf, toCompleteBody } from "../lib/completeBody";
import { completeFailure, shortLineMessage } from "../lib/completeFailure";
import { reservedSummary } from "../lib/reservedSummary";
import { toWriteFormValues } from "../lib/writeFormValues";
import type { RenderProductPicker } from "../model/productPicker";
import { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";
import { useCompleteEstimate } from "../model/useCompleteEstimate";
import CancelEstimateDialog from "./CancelEstimateDialog";
import ItemsSection from "./ItemsSection";
import SiteSection from "./SiteSection";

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
  const queryClient = useQueryClient();
  const complete = useCompleteEstimate(detail.id);
  // 막혀서 아무것도 저장하지 못했을 때 품목 표 위 빨간 안내. 다시 누르거나 다시 불러올 때까지 남는다
  const [notice, setNotice] = useState<{ message: string; reload: boolean } | null>(null);
  // 수량이 모자란 줄(줄 key) → 이 견적이 가질 수 있는 수량
  const [shortByKey, setShortByKey] = useState<Record<string, number>>({});
  const noticeRef = useRef<HTMLDivElement>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  // 고친 게 있는 채 [← 목록]·메뉴·뒤로 가기를 누르면 묻고, 창 닫기·새로 고침은 브라우저가 묻는다
  const leaveGuard = useLeaveGuard(!readOnly && form.formState.isDirty);

  const showNotice = (message: string, reload = false) => {
    setNotice({ message, reload });
    requestAnimationFrame(() => noticeRef.current?.scrollIntoView({ block: "center" }));
  };

  // 화면 검사를 먼저 하고, 틀리면 보내지 않는다 (첫 오류 칸으로 커서를 옮긴다)
  const handleComplete = () =>
    form.handleSubmit((values) => {
      setNotice(null);
      setShortByKey({});
      complete.mutate(toCompleteBody(values, basedOnOf(detail.estimate)), {
        // 성공하면 받은 견적서로 화면을 다시 채운다 (품목은 서버가 품명·규격순으로 정렬해 저장한다)
        onError: (error) => {
          const apiError = toApiError(error);
          const failure = completeFailure(apiError);
          if (failure) {
            const short: Record<string, number> = {};
            Object.entries(failure.remaining).forEach(([index, remaining]) => {
              const line = values.items[Number(index)];
              if (!line) return;
              short[line.key] = remaining;
              form.setError(`items.${Number(index)}.quantity`, {
                type: "server",
                message: shortLineMessage(remaining),
              });
            });
            setShortByKey(short);
            showNotice(failure.notice, failure.reload);
            return;
          }
          if (applyServerFieldErrors(apiError, form.setError) > 0) return;
          showNotice(`견적 완료하지 못했습니다. ${apiError.message} 아무것도 저장하지 않았습니다.`);
        },
      });
    })();

  // 그 사이 다른 사람이 완료한 견적서를 다시 받는다. 받으면 화면을 새로 채운다
  // 받은 값이 같아 화면이 다시 그려지지 않아도 고친 내용을 버리고 안내를 지운다
  const handleReload = async () => {
    await queryClient.invalidateQueries({ queryKey: estimateKeys.adminDetail(detail.id) });
    const fresh = queryClient.getQueryData<EstimateDto.AdminDetail>(
      estimateKeys.adminDetail(detail.id),
    );
    if (!fresh) return;
    form.reset(toWriteFormValues(fresh.request, fresh.estimate));
    setNotice(null);
    setShortByKey({});
  };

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

        <AdminSection title="요청서" note="고객이 보낸 그대로 · 고칠 수 없습니다">
          <RequestSheet
            estimateId={detail.id}
            customerName={detail.customerName}
            customerPhone={detail.customerPhone}
            sheet={detail.request}
          />
        </AdminSection>

        <SiteSection request={detail.request} readOnly={readOnly} />

        {notice && (
          <div ref={noticeRef}>
            <AdminErrorNotice
              className="mt-[22px] -mb-2"
              action={
                notice.reload && (
                  <AdminButton size="compact" variant="outline" onClick={handleReload}>
                    다시 불러오기
                  </AdminButton>
                )
              }
            >
              {notice.message}
            </AdminErrorNotice>
          </div>
        )}

        <ItemsSection
          readOnly={readOnly}
          renderProductPicker={renderProductPicker}
          shortByKey={shortByKey}
        />

        <AdminSection title="담당자 의견">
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
        </AdminSection>

        <div className="sticky bottom-0 z-[5] -mx-6 mt-7 -mb-[60px] flex items-center justify-between border-t border-admin-line bg-white px-6 py-3 shadow-[0_-2px_8px_rgba(0,0,0,.05)]">
          <div className="flex gap-1.5">
            <Link href={listHref} className={adminButtonClass({ variant: "outline" })}>
              ← 목록
            </Link>
            {!readOnly && (
              <AdminButton variant="dangerOutline" onClick={() => setCancelOpen(true)}>
                견적 취소
              </AdminButton>
            )}
          </div>
          {!readOnly && (
            <AdminButton
              className="h-9 min-w-[100px]"
              disabled={complete.isPending}
              onClick={handleComplete}
            >
              {first ? "견적 완료" : "다시 견적 완료"}
            </AdminButton>
          )}
        </div>
      </div>
      {!readOnly && (
        <CancelEstimateDialog
          onCanceled={() => leaveGuard.navigate("/admin/estimate?tab=canceled")}
          open={cancelOpen}
          onClose={() => setCancelOpen(false)}
          estimateId={detail.id}
          name={name}
          reserved={reservedSummary(detail.estimate)}
        />
      )}
      <AlertDialog
        open={leaveGuard.pendingHref !== null}
        kind="confirm"
        title="저장하지 않고 나갈까요?"
        confirmLabel="나가기"
        onClose={leaveGuard.stay}
        onConfirm={leaveGuard.leave}
      >
        견적서 작성은 [견적 완료]를 눌러야 저장됩니다. 고친 내용은 사라집니다.
      </AlertDialog>
    </FormProvider>
  );
}
