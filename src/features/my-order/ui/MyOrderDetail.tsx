"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  CLAIM_REASON_LABEL,
  CLAIM_STATUS_LABEL,
  CLAIM_TYPE_LABEL,
  ITEM_TYPE_LABEL,
  orderStepStatuses,
  paymentMethodLabel,
  STATUS_COLOR,
  STATUS_LABEL,
  stepTimes,
  useMyOrder,
  type OrderDto,
} from "@/entities/order";
import { ApiError } from "@/shared/api";
import {
  addDays,
  addMonths,
  cn,
  formatPhone,
  formatPrice,
  formatStoreDate,
  formatStoreDay,
  formatStoreTime,
  useRedirectWhenNotCustomer,
} from "@/shared/lib";
import { ErrorView, StatusView, StepProgress, storeButtonClass } from "@/shared/ui";
import OrderActions, { copyAccountNo } from "./OrderActions";

const CLAIM_STATUS_CLASS: Record<OrderDto.ClaimStatus, string> = {
  REQUESTED: "border-[#1a1b1f] text-[#1a1b1f]",
  APPROVED: "border-[#1e7b3c] text-[#1e7b3c]",
  REJECTED: "border-[#9a9a9a] text-[#9a9a9a]",
};

// 반품·교환 신청 기간: 배송 완료일로부터 단순 변심 7일, 불량·파손·오배송 3개월 (서버와 같다)
const CHANGE_OF_MIND_DAYS = 7;
const CLAIM_MONTHS = 3;

// 주문 상세
export default function MyOrderDetail({ id, memberName }: { id: number; memberName: string }) {
  const { data: order, error, isPending, refetch } = useMyOrder(id);
  const redirecting = useRedirectWhenNotCustomer(error);

  if (error instanceof ApiError && error.status === 404) notFound();
  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="주문을 불러오지 못했습니다." onRetry={() => refetch()} />;

  const awaiting = order.status === "AWAITING_DEPOSIT" && order.virtualAccount;
  const itemById = new Map(order.items.map((item) => [item.id, item]));
  const refunded = order.refundedAmount > 0;
  const refundPending = order.refunds.some((refund) => refund.status === "PENDING");
  const estimateName = order.estimateName
    ? order.estimateName.storeName?.trim() || "상호 미정"
    : null;

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-xl font-bold tabular-nums">{order.orderNo}</h2>
        <span className="text-[13px] text-[#8a8a8a]">
          {formatStoreDate(order.createdAt)} {formatStoreTime(order.createdAt)} 주문
        </span>
      </div>

      <div className="rounded-md border border-[#ebebeb] px-4 pt-6 pb-5">
        <Progress order={order} />
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#8a8a8a]">{nextNote(order)}</p>
        <OrderActions
          order={{
            ...order,
            representativeItemName: order.items[0]?.itemName ?? "",
            itemCount: order.items.length,
          }}
          memberName={memberName}
          layout="detail"
        />
      </div>

      {awaiting && order.virtualAccount && (
        <div className="mt-4 rounded-md border border-[#ebebeb] px-[18px] py-3.5 text-sm leading-[1.6]">
          <Pair label="입금 금액">
            <b>{formatPrice(order.totalAmount)}</b>
          </Pair>
          <Pair label="입금 계좌">
            {order.virtualAccount.bankName}
            <br />
            <span className="whitespace-nowrap tabular-nums">
              {order.virtualAccount.accountNo}
              <button
                type="button"
                onClick={() => copyAccountNo(order.virtualAccount!.accountNo)}
                className="ml-2 h-6 rounded-[4px] border border-[#d0d0d0] bg-white px-2 text-xs"
              >
                복사
              </button>
            </span>
            <br />
            <small className="text-[#8a8a8a]">예금주 {order.virtualAccount.holder}</small>
          </Pair>
          {order.virtualAccount.dueAt && (
            <Pair label="입금 기한">
              <span className="break-keep text-[#c62f35]">
                <b>{formatStoreDay(order.virtualAccount.dueAt)} 자정</b>까지이며, 미입금 시 자동
                취소됩니다.
              </span>
            </Pair>
          )}
          <p className="mt-1.5 text-xs text-[#8a8a8a]">
            주문 금액과 입금액이 다르면 입금 처리되지 않습니다.
          </p>
        </div>
      )}

      <Section
        title="주문 상품"
        note={estimateName ? `${estimateName} 견적서` : `${order.items.length}건`}
      >
        <table className="w-full border-collapse border-t-2 border-black text-sm">
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-[#ebebeb]">
                <td className="h-14 px-1.5 py-2 break-keep">
                  {item.itemName}
                  <span className="ml-1 text-[13px] text-[#8a8a8a]">
                    ({ITEM_TYPE_LABEL[item.itemType]})
                  </span>
                  <small className="block text-xs text-[#8a8a8a] tabular-nums">{item.spec}</small>
                  {item.itemType === "CUSTOM" && (
                    <span className="mt-[3px] block text-xs text-store-danger">
                      주문제작품은 제작 착수 후 단순 변심으로 취소·반품할 수 없습니다
                    </span>
                  )}
                  {item.returnedQty > 0 && (
                    <span className="mt-[3px] block text-xs text-[#2f6be0]">
                      {item.returnedQty}개 반품
                    </span>
                  )}
                </td>
                <td className="w-[70px] px-1.5 text-center text-[#555] tabular-nums">
                  {item.quantity}개
                </td>
                <td className="w-[130px] px-1.5 text-right font-semibold tabular-nums">
                  {formatPrice(item.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="배송">
        <Table>
          <Row label="받는 사람">{order.recipientName}</Row>
          <Row label="휴대폰 번호">{formatPhone(order.recipientPhone)}</Row>
          <Row label="주소">
            ({order.zipCode}) {order.address}, {order.addressDetail}
          </Row>
          {order.deliveryRequest && <Row label="배송 요청 사항">{order.deliveryRequest}</Row>}
          {order.deliveryMethod && (
            <Row label="배송 방법">
              {order.deliveryMethod === "DIRECT" ? "직접 배달" : "택배"}
              {order.courier && order.trackingNo && (
                <span className="ml-2 text-[#555] tabular-nums">
                  {order.courier} {order.trackingNo}
                </span>
              )}
            </Row>
          )}
        </Table>
      </Section>

      <Section title="결제">
        <Table>
          <Row label="결제 수단">{paymentMethodLabel(order)}</Row>
          <Row label={awaiting ? "입금할 금액" : "결제 금액"}>
            <b className="tabular-nums">{formatPrice(order.totalAmount)}</b>
          </Row>
          {refunded && (
            <Row label="환불 금액">
              <span className="text-[#c62f35] tabular-nums">
                {formatPrice(order.refundedAmount)}
              </span>{" "}
              {refundPending ? (
                <span className="text-[#8a8a8a]">환불 예정 (3영업일 이내)</span>
              ) : (
                "환불 완료"
              )}
            </Row>
          )}
        </Table>
      </Section>

      {order.claims.length > 0 && (
        <Section title="취소·반품·교환 내역">
          <ul className="border-t-2 border-black">
            {order.claims.map((claim) => {
              const lines = claim.items.map((line) => ({
                item: itemById.get(line.orderItemId),
                quantity: line.quantity,
              }));
              const amount = lines.reduce(
                (sum, line) => sum + (line.item?.unitPrice ?? 0) * line.quantity,
                0,
              );
              return (
                <li
                  key={claim.id}
                  className="flex gap-4 border-b border-[#ebebeb] px-1.5 py-3.5 text-sm leading-[1.6]"
                >
                  <span className="w-[84px] flex-none tabular-nums">
                    {formatStoreDate(claim.createdAt)}
                    <small className="block text-xs text-[#8a8a8a]">
                      {formatStoreTime(claim.createdAt)}
                    </small>
                  </span>
                  <div className="min-w-0 flex-1">
                    <b>{CLAIM_TYPE_LABEL[claim.claimType]}</b> ·{" "}
                    {lines
                      .map((line) => `${line.item?.itemName ?? ""} ${line.quantity}개`)
                      .join(", ")}
                    <span className="block text-[13px] text-[#8a8a8a]">
                      사유: {CLAIM_REASON_LABEL[claim.reasonType]}
                    </span>
                    {claim.status === "REJECTED" && claim.rejectReason && (
                      <span className="block text-[13px] text-[#c62f35]">
                        거절 사유: {claim.rejectReason}
                      </span>
                    )}
                    {claim.status === "APPROVED" && claim.claimType === "RETURN" && (
                      <span className="block text-[13px] text-[#8a8a8a]">
                        {formatPrice(amount)} 환불
                      </span>
                    )}
                  </div>
                  <span
                    className={cn(
                      "h-6 flex-none self-start rounded-[4px] border px-1.5 text-xs leading-[22px]",
                      CLAIM_STATUS_CLASS[claim.status],
                    )}
                  >
                    {CLAIM_STATUS_LABEL[claim.status]}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <div className="mt-10">
        <Link href="/my/order" className={storeButtonClass({ variant: "line", size: "action" })}>
          목록으로
        </Link>
      </div>
    </>
  );
}

// 진행 단계 막대. 취소면 닿은 단계까지 흐리게 두고 아래에 취소 일시(직원 취소면 사유도)
function Progress({ order }: { order: OrderDto.Detail }) {
  const statuses = orderStepStatuses(order);
  const times = stepTimes(order, statuses);
  const steps = statuses.map((status, index) => ({ name: STATUS_LABEL[status], at: times[index] }));

  if (order.status === "CANCELED") {
    const at = order.canceledAt;
    const staffReason =
      order.cancelReason && order.cancelReason !== "고객 주문 취소" ? order.cancelReason : null;
    return (
      <>
        <StepProgress
          steps={steps}
          current={Math.max(
            times.findLastIndex((time) => time !== null),
            0,
          )}
          color={STATUS_COLOR.CANCELED}
          stoppedNote={
            at
              ? `${formatStoreDate(at)} ${formatStoreTime(at)} 에 취소한 주문입니다.`
              : "취소한 주문입니다."
          }
        />
        {staffReason && (
          <p className="mt-1 text-center text-xs text-[#8a8a8a]">취소 사유: {staffReason}</p>
        )}
      </>
    );
  }
  return (
    <StepProgress
      steps={steps}
      current={Math.max(statuses.indexOf(order.status), 0)}
      color={STATUS_COLOR[order.status]}
    />
  );
}

// 버튼이 없어 고객이 찾을 때만 다음 할 일을 알린다
function nextNote(order: OrderDto.Detail) {
  if (order.status === "PAID" && !order.cancelable)
    return "주문제작품이 포함된 주문은 고객센터로 취소를 문의해 주세요.";
  if (order.status === "READY" || order.status === "SHIPPING")
    return "배송 준비 완료 후에는 취소 불가합니다. 수령 후 7일 이내 반품·교환을 신청해 주세요.";
  if (order.status === "DELIVERED" && order.deliveredAt) {
    const deliveredOn = order.deliveredAt.slice(0, 10);
    const changeOfMind = formatStoreDate(addDays(deliveredOn, CHANGE_OF_MIND_DAYS));
    const defect = formatStoreDate(addMonths(deliveredOn, CLAIM_MONTHS));
    return `반품·교환 신청 기간: 단순 변심 7일 이내 (${changeOfMind} 까지), 불량·파손·오배송 3개월 이내 (${defect} 까지)`;
  }
  return "";
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mt-11">
      <h3 className="mb-3 flex items-center gap-2.5 text-lg font-bold">
        {title}
        {note && <small className="text-[13px] font-normal text-[#8a8a8a]">{note}</small>}
      </h3>
      {children}
    </section>
  );
}

function Table({ children }: { children: ReactNode }) {
  return <dl className="border-t-2 border-black text-sm">{children}</dl>;
}

// 이름 칸 표 한 줄 (마이페이지 내 정보와 같은 줄)
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-center border-b border-[#ebebeb] px-1 py-2.5">
      <dt className="w-[150px] flex-none text-[#555] max-sm:w-[110px]">{label}</dt>
      <dd className="min-w-0 flex-1 break-keep">{children}</dd>
    </div>
  );
}

function Pair({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex py-1">
      <span className="w-[100px] flex-none text-[#8a8a8a]">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
