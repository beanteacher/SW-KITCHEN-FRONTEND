"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cartKeys, showCartAdded } from "@/entities/cart";
import { OrderApi, orderKeys, trackingUrl, type OrderDto } from "@/entities/order";
import { toApiError } from "@/shared/api";
import { cn, toast } from "@/shared/lib";
import { Dialog, storeButtonClass } from "@/shared/ui";
import CancelOrderDialog from "./CancelOrderDialog";

type ActionOrder = Pick<
  OrderDto.Summary,
  | "id"
  | "orderType"
  | "courier"
  | "trackingNo"
  | "cancelable"
  | "claimable"
  | "representativeItemName"
  | "itemCount"
> & { representativeImageUrl?: string | null };

interface Props {
  order: ActionOrder;
  memberName: string;
  // 목록은 같은 폭 버튼(640px 미만 한 줄에 둘씩), 상세는 오른쪽에 작은 버튼
  layout: "list" | "detail";
}

// 주문 버튼 줄: [주문 취소] [배송 조회] [반품·교환 신청] [장바구니 담기]. 할 수 있는 것만
export default function OrderActions({ order, memberName, layout }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [cancelTarget, setCancelTarget] = useState<OrderDto.Detail | null>(null);
  const [recartResult, setRecartResult] = useState<OrderDto.Recart | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const track = trackingUrl(order.courier, order.trackingNo);
  const recartable = order.orderType === "CART";

  if (!order.cancelable && !track && !order.claimable && !recartable) return null;

  // 취소 창은 주문의 지금 version 이 필요해 상세를 읽고 연다
  const openCancel = async () => {
    setFailure(null);
    try {
      setCancelTarget(
        await queryClient.fetchQuery({
          queryKey: orderKeys.detail(order.id),
          queryFn: () => OrderApi.detail(order.id),
          staleTime: 0,
        }),
      );
    } catch (error) {
      setFailure(toApiError(error).message);
    }
  };

  const recart = async () => {
    setFailure(null);
    setBusy(true);
    try {
      const result = await OrderApi.recart(order.id);
      await queryClient.cancelQueries({ queryKey: cartKeys.all });
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      if (result.skipped.length === 0) {
        const more = order.itemCount > 1 ? ` 외 ${order.itemCount - 1}건` : "";
        showCartAdded({
          title: `${order.representativeItemName}${more}`,
          imageUrl: order.representativeImageUrl ?? null,
        });
      } else setRecartResult(result);
    } catch (error) {
      setFailure(toApiError(error).message);
    } finally {
      setBusy(false);
    }
  };

  const buttonClass = (variant: "line" | "dangerLine") =>
    layout === "list"
      ? cn(
          storeButtonClass({ variant, size: "sm" }),
          "h-[34px] min-w-0 flex-1 basis-[calc(50%-4px)] text-[13px] sm:basis-0",
        )
      : cn(storeButtonClass({ variant, size: "sm" }), "h-[34px] px-3 text-[13px]");

  return (
    <>
      <div
        className={cn(
          "flex gap-2",
          layout === "list" ? "mt-4 flex-wrap sm:flex-nowrap" : "flex-wrap justify-end",
        )}
      >
        {order.cancelable && (
          <button type="button" onClick={openCancel} className={buttonClass("dangerLine")}>
            주문 취소
          </button>
        )}
        {track && (
          <a href={track} target="_blank" rel="noreferrer" className={buttonClass("line")}>
            배송 조회
          </a>
        )}
        {order.claimable && (
          <Link href={`/my/order/${order.id}/claim`} className={buttonClass("line")}>
            반품·교환 신청
          </Link>
        )}
        {recartable && (
          <button type="button" disabled={busy} onClick={recart} className={buttonClass("line")}>
            장바구니 담기
          </button>
        )}
      </div>
      {failure && <p className="mt-1.5 text-right text-xs text-store-danger">{failure}</p>}

      {cancelTarget && (
        <CancelOrderDialog
          order={cancelTarget}
          memberName={memberName}
          onClose={() => setCancelTarget(null)}
        />
      )}
      {recartResult && (
        <RecartResultDialog
          result={recartResult}
          onClose={() => setRecartResult(null)}
          onGoCart={() => router.push("/cart")}
        />
      )}
    </>
  );
}

// 일부만 담겼거나 하나도 못 담았을 때
function RecartResultDialog({
  result,
  onClose,
  onGoCart,
}: {
  result: OrderDto.Recart;
  onClose: () => void;
  onGoCart: () => void;
}) {
  const none = result.added.length === 0;
  const skipped = new Map(result.skipped.map((item) => [item.orderItemId, item.reason]));
  const added = new Map(result.added.map((item) => [item.orderItemId, item.quantity]));
  const rows = new Map(
    [...result.added, ...result.skipped].map((item) => [item.orderItemId, item]),
  );
  const note = (id: number) => {
    if (skipped.get(id) === "UNAVAILABLE") return "구매할 수 없음 - 담지 않음";
    const quantity = added.get(id);
    return quantity ? `${quantity}개 담음` : "담지 않음";
  };

  return (
    <Dialog
      variant="store"
      open
      onClose={onClose}
      title={none ? "담기 불가" : "일부만 담음"}
      titleClassName="text-danger"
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
            onClick={onGoCart}
            className={cn(storeButtonClass({ size: "sm" }), "px-6")}
          >
            장바구니로 이동
          </button>
        </>
      }
    >
      판매가 끝났거나 남은 수량이 모자란 상품이 있어 담을 수 있는 만큼만 장바구니에 담았습니다.
      <ul className="mt-2 list-disc pl-[18px] leading-[1.7]">
        {[...rows.values()].map(({ orderItemId, itemName, spec }) => (
          <li key={orderItemId}>
            {itemName}
            {spec && (
              <small className="block text-xs text-[#8a8a8a] tabular-nums">{spec}</small>
            )}{" "}
            <small className="text-[#8a8a8a]">{note(orderItemId)}</small>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

// 목록·상세에서 [복사] 같은 작은 알림
export const copyAccountNo = async (accountNo: string) => {
  await navigator.clipboard.writeText(accountNo);
  toast("계좌 번호를 복사했습니다.");
};
