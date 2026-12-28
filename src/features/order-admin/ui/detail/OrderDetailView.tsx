"use client";

import Link from "next/link";
import { type ReactNode, useRef, useState } from "react";
import { estimateName } from "@/entities/estimate";
import {
  CLAIM_REASON_LABEL,
  CLAIM_TYPE_LABEL,
  ClaimStatusStamp,
  DELIVERY_METHOD_LABEL,
  type OrderDto,
  OrderStatusStamp,
  paymentMethodLabel,
  STATUS_LABEL,
} from "@/entities/order";
import { formatDate, formatDateTime, formatNumber, formatPhone } from "@/shared/lib";
import {
  AdminButton,
  AdminEmptyRow,
  AdminErrorNotice,
  AdminInfoTable,
  type InfoRow,
  AdminPageHeader,
  AdminSection,
  AdminStamp,
  AdminTable,
  AdminTd,
  AdminTh,
  adminButtonClass,
} from "@/shared/ui/admin";
import { tabOfStatus, toOrderListQuery } from "../../lib/orderListFilters";
import { MODIFIED_NOTICE } from "../../lib/orderFailure";
import { useOrderActions } from "../../model/useOrderActions";
import DeliverDialog from "./DeliverDialog";
import EstimatePanel from "./EstimatePanel";
import ItemsTable from "./ItemsTable";
import ReadyDialog from "./ReadyDialog";
import StaffCancelDialog from "./StaffCancelDialog";
import TrackingDialog from "./TrackingDialog";

type DialogKind = "ready" | "tracking" | "deliver" | "cancel";

const DASH = <span className="text-admin-muted">-</span>;
const PENDING_COLOR = "#d97706";

interface Props {
  order: OrderDto.AdminDetail;
  onReload: () => Promise<unknown>;
}

// 주문 상세: 읽기와 처리를 함께 한다. 버튼은 서버가 준 actions 로만 정한다
export default function OrderDetailView({ order, onReload }: Props) {
  const actions = useOrderActions(order.id);
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [modified, setModified] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const noticeRef = useRef<HTMLDivElement>(null);
  const can = (action: OrderDto.Action) => order.actions.includes(action);
  const title = order.estimateName
    ? estimateName(order.estimateName.storeName, order.estimateName.customerName)
    : null;
  const query = toOrderListQuery({
    tab: tabOfStatus(order.status),
    keyword: "",
    from: "",
    to: "",
    page: 1,
  });
  const listHref = query ? `/admin/order?${query}` : "/admin/order";

  const showModified = () => {
    setDialog(null);
    setModified(true);
    requestAnimationFrame(() => noticeRef.current?.scrollIntoView({ block: "center" }));
  };

  const handleReload = async () => {
    await onReload();
    setModified(false);
  };

  const dialogProps = { order, actions, onClose: () => setDialog(null), onModified: showModified };
  const itemName = (orderItemId: number) =>
    order.items.find((item) => item.id === orderItemId)?.itemName ?? "";

  const paymentRows: InfoRow[] = [
    [
      { label: "주문 일시", value: formatDateTime(order.createdAt) },
      { label: "주문 경로", value: order.orderType === "ESTIMATE" ? "견적" : "장바구니" },
    ],
    [
      { label: "고객", value: order.ordererName },
      { label: "고객 휴대폰", value: formatPhone(order.ordererPhone) },
    ],
    [
      { label: "결제 수단", value: paymentMethodLabel(order) },
      {
        label: order.status === "AWAITING_DEPOSIT" ? "입금할 금액" : "결제 금액",
        value: <b>{formatNumber(order.totalAmount)}원</b>,
      },
    ],
  ];
  if (title) {
    paymentRows.unshift({
      highlight: true,
      cells: [
        {
          label: "견적서",
          value: (
            <div className="flex items-center gap-3">
              <b className="text-[14px]">{title} 견적서</b>
              {order.estimateStaffName && (
                <span className="text-xs text-admin-muted">
                  견적 담당 {order.estimateStaffName}
                </span>
              )}
              <AdminButton
                variant="outline"
                size="compact"
                className="ml-auto"
                onClick={() => setPanelOpen(true)}
              >
                견적서 조회
              </AdminButton>
            </div>
          ),
        },
      ],
    });
  }
  if (order.customAgreedAt) {
    paymentRows.push([{ label: "주문제작 동의", value: formatDateTime(order.customAgreedAt) }]);
  }
  if (order.status === "AWAITING_DEPOSIT" && order.virtualAccount) {
    const account = order.virtualAccount;
    paymentRows.push([
      { label: "입금 계좌", value: `${account.bankName} ${account.accountNo} ${account.holder}` },
      {
        label: "입금 기한",
        value: account.dueAt && (
          <span className="text-admin-error">
            <b>{formatDate(account.dueAt)}</b> 자정까지
          </span>
        ),
      },
    ]);
  }
  for (const refund of order.refunds) {
    paymentRows.push([{ label: "환불", value: <RefundValue refund={refund} /> }]);
  }
  if (order.status === "CANCELED" && order.canceledAt) {
    paymentRows.push(
      [
        { label: "취소 일시", value: formatDateTime(order.canceledAt) },
        {
          label: "취소한 사람",
          // 직원 취소는 직원 이름, 사유만 있으면 입금 기한이 지나 저절로 취소, 둘 다 없으면 고객 취소
          value: order.canceledByName ?? (order.cancelReason ? DASH : "고객"),
        },
      ],
      [
        {
          label: "취소 사유",
          value: <span className="whitespace-pre-wrap">{order.cancelReason || DASH}</span>,
        },
      ],
    );
  }

  const trackingLabel =
    order.courier && order.trackingNo ? `${order.courier} ${order.trackingNo}` : DASH;

  const renderNextAction = (): ReactNode => {
    if (can("READY")) {
      return <MainButton onClick={() => setDialog("ready")}>배송 준비 완료</MainButton>;
    }
    const tracking = can("TRACKING");
    const deliver = can("DELIVER");
    if (order.status === "SHIPPING") {
      return (
        <>
          {tracking && (
            <AdminButton
              variant="change"
              className="h-9 min-w-[100px]"
              onClick={() => setDialog("tracking")}
            >
              운송장 변경
            </AdminButton>
          )}
          {deliver && <MainButton onClick={() => setDialog("deliver")}>배송 완료</MainButton>}
        </>
      );
    }
    if (tracking) return <MainButton onClick={() => setDialog("tracking")}>운송장 등록</MainButton>;
    if (deliver) return <MainButton onClick={() => setDialog("deliver")}>배송 완료</MainButton>;
    return null;
  };

  return (
    // 아래 고정 줄이 늘 화면 바닥에 붙도록 본문 높이를 화면 높이(위 띠·본문 위 여백 뺀)로 채운다
    <div className="flex min-h-[calc(100dvh-76px)] flex-col">
      <AdminPageHeader
        title={`${order.orderNo} 주문`}
        tight
        action={<OrderStatusStamp status={order.status} />}
      />

      {modified && (
        <div ref={noticeRef}>
          <AdminErrorNotice
            className="mt-3"
            action={
              <AdminButton size="compact" variant="outline" onClick={handleReload}>
                다시 불러오기
              </AdminButton>
            }
          >
            {MODIFIED_NOTICE}
          </AdminErrorNotice>
        </div>
      )}

      <AdminSection title="주문 상품" note={`${order.items.length}건`}>
        <ItemsTable
          rows={order.items.map((item) => ({
            ...item,
            key: item.id,
            note: item.returnedQty > 0 ? `${item.returnedQty}개 반품` : undefined,
          }))}
          total={order.totalAmount}
        />
      </AdminSection>

      <AdminSection title="주문·결제">
        <AdminInfoTable rows={paymentRows} />
      </AdminSection>

      <AdminSection title="배송">
        <AdminInfoTable
          rows={[
            [
              { label: "받는 사람", value: order.recipientName },
              { label: "받는 사람 휴대폰", value: formatPhone(order.recipientPhone) },
            ],
            [
              {
                label: "주소",
                value: `(${order.zipCode}) ${order.address}, ${order.addressDetail}`,
              },
            ],
            [{ label: "배송 요청 사항", value: order.deliveryRequest || DASH }],
            [
              {
                label: "배송 방법",
                value: order.deliveryMethod ? DELIVERY_METHOD_LABEL[order.deliveryMethod] : DASH,
              },
              { label: "운송장", value: trackingLabel },
            ],
            !!order.deliveredAt && [
              { label: "배송 완료 일시", value: formatDateTime(order.deliveredAt) },
            ],
          ]}
        />
      </AdminSection>

      {order.claims.length > 0 && (
        <AdminSection title="반품·교환">
          <AdminTable>
            <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
              <colgroup>
                <col className="w-40" />
                <col className="w-20" />
                <col />
                <col className="w-[200px]" />
                <col className="w-20" />
              </colgroup>
              <thead>
                <tr>
                  <AdminTh>신청 일시</AdminTh>
                  <AdminTh>종류</AdminTh>
                  <AdminTh>상품</AdminTh>
                  <AdminTh>사유</AdminTh>
                  <AdminTh>상태</AdminTh>
                </tr>
              </thead>
              <tbody>
                {order.claims.map((claim) => (
                  <tr key={claim.id}>
                    <AdminTd className="h-11 tabular-nums">
                      {formatDateTime(claim.createdAt)}
                    </AdminTd>
                    <AdminTd>{CLAIM_TYPE_LABEL[claim.claimType]}</AdminTd>
                    <AdminTd className="text-left wrap-anywhere">
                      {claim.items
                        .map((item) => `${itemName(item.orderItemId)} ${item.quantity}개`)
                        .join(" · ")}
                    </AdminTd>
                    <AdminTd>{CLAIM_REASON_LABEL[claim.reasonType]}</AdminTd>
                    <AdminTd>
                      <ClaimStatusStamp status={claim.status} />
                    </AdminTd>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTable>
        </AdminSection>
      )}

      <AdminSection title="상태 기록">
        <AdminTable className="mb-7">
          <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
            <colgroup>
              <col className="w-[200px]" />
              <col className="w-40" />
              <col />
            </colgroup>
            <thead>
              <tr>
                <AdminTh>일시</AdminTh>
                <AdminTh>상태</AdminTh>
                <AdminTh>처리한 사람</AdminTh>
              </tr>
            </thead>
            <tbody>
              {order.history.length === 0 ? (
                <AdminEmptyRow colSpan={3}>기록이 없습니다.</AdminEmptyRow>
              ) : (
                order.history.map((row, index) => (
                  <tr key={index}>
                    <AdminTd className="h-11 tabular-nums">{formatDateTime(row.createdAt)}</AdminTd>
                    <AdminTd>{STATUS_LABEL[row.status]}</AdminTd>
                    <AdminTd>{row.changedByName ?? DASH}</AdminTd>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </AdminTable>
      </AdminSection>

      <div className="sticky bottom-0 z-[5] -mx-6 mt-auto -mb-[60px] flex items-center justify-between border-t border-admin-line bg-white px-6 py-3 shadow-[0_-2px_8px_rgba(0,0,0,.05)]">
        <div className="flex gap-1.5">
          <Link href={listHref} className={adminButtonClass({ variant: "outline" })}>
            ← 목록
          </Link>
          {can("CANCEL") && (
            <AdminButton variant="dangerOutline" onClick={() => setDialog("cancel")}>
              주문 취소
            </AdminButton>
          )}
        </div>
        <div className="flex gap-1.5">{renderNextAction()}</div>
      </div>

      {dialog === "ready" && <ReadyDialog {...dialogProps} />}
      {dialog === "tracking" && <TrackingDialog {...dialogProps} />}
      {dialog === "deliver" && <DeliverDialog {...dialogProps} />}
      {dialog === "cancel" && <StaffCancelDialog {...dialogProps} />}
      {title && (
        <EstimatePanel
          estimateId={panelOpen ? order.estimateRequestId : null}
          title={`${title} 견적서`}
          onClose={() => setPanelOpen(false)}
        />
      )}
    </div>
  );
}

function MainButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <AdminButton className="h-9 min-w-[100px]" onClick={onClick}>
      {children}
    </AdminButton>
  );
}

// 환불 줄: 금액(빨강) + 계좌 이체 전이면 주황 "환불 대기"와 이체할 계좌, 자동 환불이 끝나기 전이면 회색 "환불 처리 중", 끝났으면 회색 "환불 완료"
export function RefundValue({ refund }: { refund: OrderDto.AdminRefund }) {
  return (
    <span className="flex items-center gap-2">
      <b className="text-admin-error">{formatNumber(refund.amount)}원</b>
      {refund.status === "PENDING" && refund.method === "TRANSFER" ? (
        <>
          <AdminStamp color={PENDING_COLOR}>환불 대기</AdminStamp>
          {refund.bankName && (
            <span className="text-admin-muted">
              계좌 이체 - {refund.bankName} {refund.accountNo} {refund.holder}
            </span>
          )}
        </>
      ) : (
        <span className="text-admin-muted">
          {refund.status === "PENDING" ? "환불 처리 중" : "환불 완료"}
        </span>
      )}
    </span>
  );
}
