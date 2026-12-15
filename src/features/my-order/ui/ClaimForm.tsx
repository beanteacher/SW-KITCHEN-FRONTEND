"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  CLAIM_REASON_LABEL,
  ITEM_TYPE_LABEL,
  OrderApi,
  orderKeys,
  useMyOrder,
  type OrderDto,
} from "@/entities/order";
import { ApiError, toApiError } from "@/shared/api";
import { cn, formatPrice, toast, useLeaveGuard, useRedirectWhenNotCustomer } from "@/shared/lib";
import { Dialog, ErrorView, StatusView, storeButtonClass, StoreFieldMessage } from "@/shared/ui";
import { checkClaim, refundEstimate, type ClaimDraft, type ClaimErrors } from "../lib/claimCheck";
import { refundAccountServerErrors } from "../lib/refundAccount";
import RefundAccountFields from "./RefundAccountFields";

const REASONS: OrderDto.ClaimReason[] = ["CHANGE_OF_MIND", "DEFECT", "WRONG_ITEM"];

// SCR-030 반품·교환 신청
export default function ClaimForm({ id, memberName }: { id: number; memberName: string }) {
  const { data: order, error, isPending, refetch } = useMyOrder(id);
  const redirecting = useRedirectWhenNotCustomer(error);

  if (error instanceof ApiError && error.status === 404) notFound();
  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="주문을 불러오지 못했습니다." onRetry={() => refetch()} />;
  return <ClaimFormBody order={order} memberName={memberName} />;
}

function ClaimFormBody({ order, memberName }: { order: OrderDto.Detail; memberName: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ClaimDraft>({
    claimType: "RETURN",
    picked: {},
    reasonType: null,
    reasonDetail: "",
    noticeAgreed: false,
    refundAccount: { bankCode: "", accountNo: "", holder: memberName },
  });
  const [errors, setErrors] = useState<ClaimErrors>({});
  // 그 사이 수량이 바뀌었을 때 품목 줄 아래 서버 문구
  const [itemErrors, setItemErrors] = useState<Record<number, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const dirty =
    !sent &&
    (Object.keys(draft.picked).length > 0 ||
      draft.reasonType !== null ||
      draft.reasonDetail !== "");
  const leaveGuard = useLeaveGuard(dirty);

  const isReturn = draft.claimType === "RETURN";
  const needsAccount = isReturn && order.paymentMethod === "VIRTUAL_ACCOUNT";

  // 고치면 그 칸의 빨간 표시는 바로 사라진다
  const update = (patch: Partial<ClaimDraft>, clear: (keyof ClaimErrors)[]) => {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      clear.forEach((key) => delete next[key]);
      return next;
    });
  };

  const toggle = (item: OrderDto.Item, on: boolean) => {
    const picked = { ...draft.picked };
    if (on) picked[item.id] = 1;
    else delete picked[item.id];
    setItemErrors((current) => ({ ...current, [item.id]: "" }));
    update({ picked }, ["items"]);
  };

  const submit = async () => {
    setFailure(null);
    const found = checkClaim(draft, needsAccount);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() =>
        document.querySelector("[data-claim-error]")?.scrollIntoView({ block: "center" }),
      );
      return;
    }
    setSending(true);
    const items = order.items.filter((item) => draft.picked[item.id]);
    try {
      const detail = await OrderApi.claim(order.id, {
        claimType: draft.claimType,
        reasonType: draft.reasonType!,
        reasonDetail: draft.reasonDetail.trim(),
        noticeAgreed: draft.noticeAgreed,
        items: items.map((item) => ({ orderItemId: item.id, quantity: draft.picked[item.id] })),
        ...(needsAccount && {
          refundAccount: { ...draft.refundAccount, holder: draft.refundAccount.holder.trim() },
        }),
      });
      setSent(true);
      queryClient.setQueryData(orderKeys.detail(order.id), detail);
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      toast(isReturn ? "반품을 신청했습니다." : "교환을 신청했습니다.");
      router.push(`/my/order/${order.id}`);
    } catch (error) {
      const apiError = toApiError(error);
      // items[i].quantity 처럼 품목에 붙은 문구는 그 줄 아래에
      const byItem: Record<number, string> = {};
      apiError.fieldErrors.forEach(({ field, message }) => {
        const index = /^items\[(\d+)\]/.exec(field)?.[1];
        if (index !== undefined && items[Number(index)]) byItem[items[Number(index)].id] = message;
      });
      if (Object.keys(byItem).length > 0) {
        setItemErrors(byItem);
      } else if (apiError.code === "CLAIM_NOT_ALLOWED") {
        setBlocked(apiError.message);
      } else if (apiError.code === "REFUND_ACCOUNT_REQUIRED") {
        setErrors({ refundAccount: { bankCode: "환불받을 계좌를 입력해 주세요." } });
      } else {
        const account = refundAccountServerErrors(apiError.fieldErrors);
        if (Object.keys(account).length > 0) setErrors({ refundAccount: account });
        else setFailure(apiError.fieldErrors[0]?.message ?? apiError.message);
      }
    } finally {
      setSending(false);
    }
  };

  const refund = refundEstimate(order.items, draft.picked);

  return (
    <>
      <h2 className="mb-3 flex items-baseline gap-2.5 text-xl font-bold">
        반품·교환 신청
        <small className="text-[13px] font-normal text-[#8a8a8a] tabular-nums">
          {order.orderNo}
        </small>
      </h2>
      <div className="border-t-2 border-black text-sm">
        <Row label="신청 종류" required>
          <div
            role="radiogroup"
            aria-label="신청 종류"
            className="grid items-start gap-2.5 sm:grid-cols-2"
          >
            {(["RETURN", "EXCHANGE"] as const).map((type) => {
              const on = draft.claimType === type;
              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => update({ claimType: type }, ["items", "refundAccount"])}
                  className={cn(
                    "block rounded-md bg-white px-4 py-3.5 text-left",
                    on ? "border-[1.5px] border-black" : "border border-[#e0e0e0]",
                  )}
                >
                  <b className="flex items-center gap-2 text-[15px] text-[#222]">
                    <span
                      className={cn(
                        "size-4 flex-none rounded-full",
                        on ? "border-[5px] border-black" : "border-[1.5px] border-[#c4c4c4]",
                      )}
                    />
                    {type === "RETURN" ? "반품" : "교환"}
                  </b>
                </button>
              );
            })}
          </div>
          {!isReturn && (
            <p className="mx-0.5 mt-1.5 text-xs text-[#8a8a8a]">
              교환은 동일 상품·동일 규격으로만 가능합니다. 재고가 없으면 반품으로 안내됩니다.
            </p>
          )}
        </Row>

        <Row label="상품" required>
          <ul
            data-claim-error={errors.items ? "" : undefined}
            className={cn(
              "rounded-md border",
              errors.items ? "border-store-danger" : "border-[#e5e5e5]",
            )}
          >
            {order.items.map((item) => {
              const off = item.claimableQty === 0;
              const picked = draft.picked[item.id];
              return (
                <li key={item.id} className="border-b border-[#f0f0f0] px-3.5 py-3 last:border-b-0">
                  <div className={cn("flex flex-wrap items-center gap-3", off && "opacity-50")}>
                    <input
                      type="checkbox"
                      aria-label={`${item.itemName} 고르기`}
                      checked={Boolean(picked)}
                      disabled={off}
                      onChange={(event) => toggle(item, event.target.checked)}
                      className="size-[18px] flex-none accent-black"
                    />
                    <div className="min-w-0 flex-1 leading-normal">
                      {item.itemName} ({ITEM_TYPE_LABEL[item.itemType]})
                      <small className="block text-xs text-[#8a8a8a] tabular-nums">
                        {item.spec} · {formatPrice(item.unitPrice)}
                      </small>
                      {item.returnedQty > 0 && (
                        <small className="block text-xs text-[#8a8a8a]">
                          {item.quantity}개 중 {item.returnedQty}개 반품됨
                        </small>
                      )}
                    </div>
                    <span className="flex items-center gap-1.5 text-xs text-[#8a8a8a] max-sm:ml-[30px]">
                      <span className="inline-flex h-8 items-center rounded-[4px] border border-[#dddfe1] bg-white">
                        <button
                          type="button"
                          aria-label="수량 빼기"
                          disabled={!picked || picked <= 1}
                          onClick={() =>
                            update({ picked: { ...draft.picked, [item.id]: picked - 1 } }, [])
                          }
                          className="size-[30px] text-lg text-[#333] disabled:text-[#ccc]"
                        >
                          −
                        </button>
                        <span className="min-w-8 text-center text-sm text-black tabular-nums">
                          {picked ?? 1}
                        </span>
                        <button
                          type="button"
                          aria-label="수량 더하기"
                          disabled={!picked || picked >= item.claimableQty}
                          onClick={() =>
                            update({ picked: { ...draft.picked, [item.id]: picked + 1 } }, [])
                          }
                          className="size-[30px] text-lg text-[#333] disabled:text-[#ccc]"
                        >
                          +
                        </button>
                      </span>
                      / {item.claimableQty}개
                    </span>
                  </div>
                  {off && (
                    <p
                      className={cn(
                        "mt-1 ml-[30px] text-xs",
                        item.itemType === "CUSTOM" ? "text-store-danger" : "text-[#8a8a8a]",
                      )}
                    >
                      {item.itemType === "CUSTOM"
                        ? "주문제작품은 반품·교환할 수 없습니다"
                        : "이미 신청했거나 반품된 상품입니다"}
                    </p>
                  )}
                  {itemErrors[item.id] && (
                    <p className="mt-1 ml-[30px] text-xs text-store-danger">
                      {itemErrors[item.id]}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          {errors.items && <StoreFieldMessage>{errors.items}</StoreFieldMessage>}
        </Row>

        <Row label="사유" required>
          <div
            role="radiogroup"
            aria-label="사유"
            data-claim-error={errors.reasonType ? "" : undefined}
            className="inline-flex"
          >
            {REASONS.map((reason, index) => {
              const on = draft.reasonType === reason;
              return (
                <button
                  key={reason}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => update({ reasonType: reason }, ["reasonType"])}
                  className={cn(
                    "h-10 border px-4 text-sm whitespace-nowrap",
                    index === 0 && "rounded-l-[4px]",
                    index === REASONS.length - 1 && "rounded-r-[4px]",
                    index > 0 && "-ml-px",
                    on
                      ? "relative z-10 border-black bg-black text-white"
                      : errors.reasonType
                        ? "border-store-danger bg-white"
                        : "border-[#d0d0d0] bg-white",
                  )}
                >
                  {CLAIM_REASON_LABEL[reason]}
                </button>
              );
            })}
          </div>
          {errors.reasonType && <StoreFieldMessage>{errors.reasonType}</StoreFieldMessage>}
        </Row>

        <Row label="설명" required>
          <textarea
            aria-label="설명"
            maxLength={1000}
            rows={4}
            value={draft.reasonDetail}
            data-claim-error={errors.reasonDetail ? "" : undefined}
            onChange={(event) => update({ reasonDetail: event.target.value }, ["reasonDetail"])}
            placeholder="상품 상태와 사유를 자세히 입력해 주세요. 불량·파손이면 어디가 어떤지 적어 주세요."
            className={cn(
              "w-full rounded-[4px] border px-2.5 py-2 text-sm outline-none placeholder:text-[#8a8a8a] focus:border-black",
              errors.reasonDetail ? "border-store-danger" : "border-[#d0d0d0]",
            )}
          />
          {errors.reasonDetail && <StoreFieldMessage>{errors.reasonDetail}</StoreFieldMessage>}
        </Row>

        {needsAccount && (
          <Row label="환불 계좌" required>
            <div data-claim-error={errors.refundAccount ? "" : undefined}>
              <RefundAccountFields
                value={draft.refundAccount}
                onChange={(refundAccount) => update({ refundAccount }, ["refundAccount"])}
                errors={errors.refundAccount}
              />
            </div>
            <p className="mx-0.5 mt-1.5 text-xs text-[#8a8a8a]">
              승인 후 <b>3영업일 이내</b> 이 계좌로 환불됩니다.
            </p>
          </Row>
        )}

        {isReturn && (
          <Row label="환불 예정 금액">
            <b className="text-base tabular-nums">{formatPrice(refund)}</b>
            {order.paymentMethod === "CARD" && (
              <p className="mx-0.5 mt-1 text-xs text-[#8a8a8a]">
                승인 후 결제한 카드로 환불됩니다.
              </p>
            )}
          </Row>
        )}
      </div>

      <div
        data-claim-error={errors.noticeAgreed ? "" : undefined}
        className="mt-6 rounded-[4px] bg-[#f5f5f5] px-[18px] py-4 text-[13px] leading-[1.7] text-[#555]"
      >
        <h3 className="mb-2 text-sm font-bold text-[#222]">반품·교환 안내</h3>
        <ul className="list-disc pl-[18px]">
          <li>
            반품 상품은 <b className="text-[#222]">도착 후 검수</b>를 거쳐 승인됩니다.
          </li>
          <li>
            사용 흔적이나 훼손이 있으면 반품·교환이 <b className="text-[#222]">거절</b>되며, 왕복
            배송비는 고객 부담입니다.
          </li>
          <li>
            반품 배송비는 <b className="text-[#222]">단순 변심은 고객 부담</b>,{" "}
            <b className="text-[#222]">불량·파손·오배송은 당사 부담</b>입니다.
          </li>
          <li>회수 방법과 일정은 담당자가 연락드려 안내합니다.</li>
        </ul>
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-[#222]">
          <input
            type="checkbox"
            checked={draft.noticeAgreed}
            onChange={(event) => update({ noticeAgreed: event.target.checked }, ["noticeAgreed"])}
            className="size-[18px] accent-black"
          />
          [필수] 위 내용을 확인했습니다.
        </label>
        {errors.noticeAgreed && <StoreFieldMessage>{errors.noticeAgreed}</StoreFieldMessage>}
      </div>

      {failure && (
        <p role="alert" className="mt-4 text-center text-[13px] text-store-danger">
          {failure}
        </p>
      )}
      <div className="mt-8 flex justify-center gap-2">
        {/* 링크라서 입력한 채 누르면 떠나기 묻는 창이 먼저 뜬다 */}
        <Link
          href={`/my/order/${order.id}`}
          className={cn(storeButtonClass({ variant: "line" }), "min-w-[140px]")}
        >
          취소
        </Link>
        <button
          type="button"
          disabled={sending}
          onClick={submit}
          className={cn(storeButtonClass(), "min-w-[140px]")}
        >
          신청하기
        </button>
      </div>

      <Dialog
        variant="store"
        open={blocked !== null}
        onClose={() => router.push(`/my/order/${order.id}`)}
        title="신청 불가"
        titleClassName="text-danger"
        actions={
          <button
            type="button"
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: orderKeys.all });
              router.push(`/my/order/${order.id}`);
            }}
            className={cn(storeButtonClass({ size: "sm" }), "px-6")}
          >
            확인
          </button>
        }
      >
        {blocked}
      </Dialog>
      <Dialog
        variant="store"
        open={leaveGuard.pendingHref !== null}
        onClose={leaveGuard.stay}
        title="작성을 그만둘까요?"
        actions={
          <>
            <button
              type="button"
              onClick={leaveGuard.stay}
              className={cn(storeButtonClass({ variant: "line", size: "sm" }), "px-6")}
            >
              계속 작성
            </button>
            <button
              type="button"
              onClick={leaveGuard.leave}
              className={cn(storeButtonClass({ variant: "danger", size: "sm" }), "px-6")}
            >
              나가기
            </button>
          </>
        }
      >
        입력한 내용은 저장되지 않습니다.
      </Dialog>
    </>
  );
}

// 폼 한 줄: 왼쪽 이름 150px (640px 미만은 이름을 위로)
function Row({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-[#ebebeb] px-1 py-4 sm:flex-row sm:gap-0">
      <span className="flex-none font-medium text-[#333] sm:w-[150px] sm:pt-2">
        {label}
        {required && <span className="text-[#f31110]"> *</span>}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
