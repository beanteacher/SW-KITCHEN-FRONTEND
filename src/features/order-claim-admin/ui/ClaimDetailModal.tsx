"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useState } from "react";
import {
  CLAIM_REASON_LABEL,
  CLAIM_TYPE_LABEL,
  ClaimStatusStamp,
  DELIVERY_METHOD_LABEL,
  type OrderDto,
  paymentMethodLabel,
  useAdminClaim,
} from "@/entities/order";
import { ItemTypeBadge } from "@/entities/product";
import { ApiError, toApiError } from "@/shared/api";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatPhone,
  toast,
  todayIso,
} from "@/shared/lib";
import { ErrorView, StatusView } from "@/shared/ui";
import {
  AdminButton,
  AdminDatePicker,
  AdminErrorNotice,
  AdminFieldError,
  AdminInfoTable,
  AdminModal,
  AdminSection,
  AdminTable,
  AdminTd,
  AdminTh,
  type InfoCell,
} from "@/shared/ui/admin";
import { isStockShort } from "../lib/claimList";
import { useClaimActions } from "../model/useClaimActions";
import { ApproveDialog, RejectDialog } from "./ClaimDecisionDialogs";

interface Props {
  claimId: number;
  onClose: () => void;
  // 다른 사람이 먼저 처리함: 모달을 닫고 목록 위에 안내
  onAlreadyProcessed: (message: string) => void;
}

const DASH = <span className="text-admin-muted">-</span>;
const NUM = "text-right tabular-nums whitespace-nowrap";

// 반품·교환 신청 상세 (넓은 모달). 목록에서 이어서 처리하므로 화면을 옮기지 않는다
export default function ClaimDetailModal({ claimId, onClose, onAlreadyProcessed }: Props) {
  const { data: claim, error, isPending, refetch } = useAdminClaim(claimId);
  const actions = useClaimActions(claimId);
  const [dialog, setDialog] = useState<"approve" | "reject" | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string>();
  const [receiveError, setReceiveError] = useState<string>();

  if (error instanceof ApiError && error.status === 404) notFound();

  const closeDialog = () => {
    setDialog(null);
    setDialogError(null);
    setFieldError(undefined);
  };

  const handleFailure = (cause: unknown, gatewayMessage?: string) => {
    if (!claim) return;
    const apiError = toApiError(cause);
    const type = CLAIM_TYPE_LABEL[claim.claimType];
    if (apiError.code === "CLAIM_ALREADY_PROCESSED") {
      onAlreadyProcessed(
        `${claim.orderNo} ${type}은 다른 사람이 먼저 처리했습니다. 목록을 새로 불러왔습니다.`,
      );
      return;
    }
    if (apiError.code === "CLAIM_STOCK_SHORT") {
      closeDialog();
      refetch();
      return;
    }
    if (gatewayMessage && apiError.code === "PAYMENT_GATEWAY_ERROR") {
      setDialogError(gatewayMessage);
      return;
    }
    const reason = apiError.fieldErrors.find((field) => field.field === "reason");
    if (reason) return setFieldError(reason.message);
    setDialogError(apiError.message);
  };

  const handleReceive = (receivedOn: string) => {
    setReceiveError(undefined);
    actions.receive.mutate(receivedOn, {
      onSuccess: () => toast("도착일을 저장했습니다."),
      onError: (cause) => {
        const apiError = toApiError(cause);
        if (apiError.code === "CLAIM_ALREADY_PROCESSED") return handleFailure(cause);
        setReceiveError(apiError.fieldErrors[0]?.message ?? apiError.message);
      },
    });
  };

  const handleApprove = () => {
    if (!claim) return;
    setDialogError(null);
    actions.approve.mutate(undefined, {
      onSuccess: () => {
        onClose();
        toast(`${CLAIM_TYPE_LABEL[claim.claimType]}을 승인했습니다.`);
      },
      onError: (cause) => handleFailure(cause, "환불하지 못했습니다. 잠시 뒤 다시 시도해 주세요."),
    });
  };

  const handleReject = (reason: string) => {
    if (!claim) return;
    setDialogError(null);
    setFieldError(undefined);
    actions.reject.mutate(reason, {
      onSuccess: () => {
        onClose();
        toast(`${CLAIM_TYPE_LABEL[claim.claimType]}을 거절했습니다.`);
      },
      onError: (cause) => handleFailure(cause),
    });
  };

  const requested = claim?.status === "REQUESTED";
  const short = claim ? requested && isStockShort(claim) : false;

  return (
    <AdminModal
      open
      wide
      onClose={onClose}
      title={claim ? `${claim.orderNo} ${CLAIM_TYPE_LABEL[claim.claimType]}` : "반품·교환 신청"}
      description={
        requested &&
        "상품이 도착하면 도착일을 넣고, 상태를 확인해 [승인]하거나 사유를 적어 [거절]해 주세요."
      }
      actions={
        requested && (
          <>
            <AdminButton variant="dangerOutline" onClick={() => setDialog("reject")}>
              거절
            </AdminButton>
            <AdminButton disabled={short} onClick={() => setDialog("approve")}>
              승인
            </AdminButton>
          </>
        )
      }
    >
      {error && !claim && (
        <ErrorView
          variant="admin"
          onRetry={() => refetch()}
          message="신청을 불러오지 못했습니다."
        />
      )}
      {isPending && <StatusView message="불러오는 중…" />}
      {claim && (
        <>
          <ClaimBody
            claim={claim}
            short={short}
            receiveError={receiveError}
            onReceive={handleReceive}
          />
          {dialog === "approve" && (
            <ApproveDialog
              claim={claim}
              pending={actions.approve.isPending}
              error={dialogError}
              onClose={closeDialog}
              onApprove={handleApprove}
            />
          )}
          {dialog === "reject" && (
            <RejectDialog
              claim={claim}
              pending={actions.reject.isPending}
              error={dialogError}
              fieldError={fieldError}
              onClose={closeDialog}
              onReject={handleReject}
            />
          )}
        </>
      )}
    </AdminModal>
  );
}

function ClaimBody({
  claim,
  short,
  receiveError,
  onReceive,
}: {
  claim: OrderDto.AdminClaimDetail;
  short: boolean;
  receiveError?: string;
  onReceive: (receivedOn: string) => void;
}) {
  const isReturn = claim.claimType === "RETURN";
  const rejected = claim.status === "REJECTED";
  // 거절한 반품은 돈이 돌아가지 않아 "반품 금액"으로 쓰고 합계 줄을 두지 않는다
  const amountLabel = rejected ? "반품 금액" : "환불 금액";
  const columnCount = 7;
  const received: InfoCell = {
    label: "도착일",
    value:
      claim.status === "REQUESTED" ? (
        <>
          <AdminDatePicker
            label="도착일"
            value={claim.receivedOn ?? ""}
            min={claim.createdAt.slice(0, 10)}
            max={todayIso()}
            invalid={Boolean(receiveError)}
            onChange={onReceive}
          />
          {receiveError && <AdminFieldError>{receiveError}</AdminFieldError>}
        </>
      ) : claim.receivedOn ? (
        formatDate(claim.receivedOn)
      ) : (
        DASH
      ),
  };

  return (
    <>
      <AdminSection title="신청">
        <AdminInfoTable
          rows={[
            [
              { label: "신청 일시", value: formatDateTime(claim.createdAt) },
              { label: "상태", value: <ClaimStatusStamp status={claim.status} /> },
            ],
            [
              { label: "종류", value: CLAIM_TYPE_LABEL[claim.claimType] },
              { label: "사유", value: CLAIM_REASON_LABEL[claim.reasonType] },
            ],
            [
              {
                label: "설명",
                value: <span className="whitespace-pre-wrap">{claim.reasonDetail || DASH}</span>,
              },
            ],
            isReturn && !rejected
              ? [
                  received,
                  {
                    label: "환불 기한",
                    value: claim.refundDueOn ? (
                      <b className={requestedClass(claim)}>{formatDate(claim.refundDueOn)}</b>
                    ) : (
                      <span className="text-admin-muted">도착일부터 3영업일</span>
                    ),
                  },
                ]
              : [received],
            isReturn &&
              claim.hasRefundAccount && [{ label: "환불 계좌", value: "고객이 신청 때 입력함" }],
            !!claim.processedAt && [
              { label: "처리 일시", value: formatDateTime(claim.processedAt) },
            ],
            rejected && [
              {
                label: "거절 사유",
                value: (
                  <span className="whitespace-pre-wrap text-admin-error">{claim.rejectReason}</span>
                ),
              },
            ],
          ]}
        />
      </AdminSection>

      <AdminSection title="상품" note={`${claim.items.length}건`}>
        <AdminTable>
          <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
            <colgroup>
              <col className="w-[90px]" />
              <col />
              <col className="w-[140px]" />
              <col className="w-[130px]" />
              <col className="w-[70px]" />
              <col className="w-[120px]" />
              <col className="w-[130px]" />
            </colgroup>
            <thead>
              <tr>
                <AdminTh>구분</AdminTh>
                <AdminTh>품명</AdminTh>
                <AdminTh>상품 코드</AdminTh>
                <AdminTh>규격</AdminTh>
                <AdminTh>수량</AdminTh>
                <AdminTh>단가</AdminTh>
                <AdminTh>{isReturn ? amountLabel : "남은 수량"}</AdminTh>
              </tr>
            </thead>
            <tbody>
              {claim.items.map((item) => (
                <tr key={item.orderItemId}>
                  <AdminTd className="h-11">
                    <ItemTypeBadge itemType={item.itemType} />
                  </AdminTd>
                  <AdminTd className="text-left wrap-anywhere">{item.itemName}</AdminTd>
                  <AdminTd>{item.productCode ?? DASH}</AdminTd>
                  <AdminTd className="wrap-anywhere">{item.spec}</AdminTd>
                  <AdminTd>{item.quantity}</AdminTd>
                  <AdminTd className={NUM}>{formatNumber(item.unitPrice)}원</AdminTd>
                  {isReturn ? (
                    <AdminTd className={NUM}>{formatNumber(item.refundAmount ?? 0)}원</AdminTd>
                  ) : (
                    <AdminTd>
                      <RemainQty item={item} />
                    </AdminTd>
                  )}
                </tr>
              ))}
              {isReturn && !rejected && (
                <tr className="bg-[#fafafa] [&>*]:border-b-0">
                  <AdminTd colSpan={columnCount - 1} className="h-11 text-right font-bold">
                    환불 금액
                  </AdminTd>
                  <AdminTd className={`${NUM} text-[14px] font-bold`}>
                    {formatNumber(claim.refundAmount)}원
                  </AdminTd>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTable>
        {short && (
          <AdminErrorNotice className="mt-3">
            남은 수량이 모자라 교환을 승인할 수 없습니다. [거절]하고 고객에게 반품을 안내해 주세요.
          </AdminErrorNotice>
        )}
      </AdminSection>

      <AdminSection title="주문">
        <AdminInfoTable
          rows={[
            [
              {
                label: "주문 번호",
                value: (
                  <Link href={`/admin/order/${claim.orderId}`} className="text-[#1a56c4] underline">
                    {claim.orderNo}
                  </Link>
                ),
              },
              { label: "결제 수단", value: paymentMethodLabel(claim) },
            ],
            [
              { label: "고객", value: claim.ordererName },
              { label: "고객 휴대폰", value: formatPhone(claim.ordererPhone) },
            ],
            [
              {
                label: "배송 방법",
                value: claim.deliveryMethod ? DELIVERY_METHOD_LABEL[claim.deliveryMethod] : DASH,
              },
              {
                label: "배송 완료 일시",
                value: claim.deliveredAt ? formatDateTime(claim.deliveredAt) : DASH,
              },
            ],
            [
              {
                label: "주소",
                value: `(${claim.zipCode}) ${claim.address}, ${claim.addressDetail}`,
              },
            ],
          ]}
        />
      </AdminSection>
    </>
  );
}

// 아직 환불하지 않은 신청의 기한은 빨강
const requestedClass = (claim: OrderDto.AdminClaimDetail) =>
  claim.status === "REQUESTED" ? "text-admin-error" : undefined;

// 교환 남은 수량: 파랑 굵게, 모자라면 빨강 "남은 0", 신제품은 회색 -
function RemainQty({ item }: { item: OrderDto.AdminClaimItem }) {
  if (item.visibleQty === null) return DASH;
  const lacking = item.visibleQty < item.quantity;
  return (
    <b className={lacking ? "text-admin-error" : "text-[#1a56c4]"}>
      {lacking ? `남은 ${item.visibleQty}` : item.visibleQty}
    </b>
  );
}
