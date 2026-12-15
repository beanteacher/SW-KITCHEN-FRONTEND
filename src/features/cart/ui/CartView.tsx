"use client";

import { Refrigerator, X } from "lucide-react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  cartAddError,
  useCart,
  useChangeCartQty,
  useRemoveFromCart,
  type CartDto,
} from "@/entities/cart";
import { SalesTypeBadge } from "@/entities/product";
import { useMe } from "@/features/auth";
import { ApiError, toApiError } from "@/shared/api";
import { cn, formatPrice } from "@/shared/lib";
import { ErrorView, StatusView, storeButtonClass, StoreFieldMessage } from "@/shared/ui";
import { formatCartSpec, groupByManufacturer, isPickable, summarize } from "../lib/cartSummary";
import PriceSummary from "./PriceSummary";

const CHECK_CLASS = "size-5 cursor-pointer accent-[#1a1b1f] disabled:cursor-default";

// SCR-025 장바구니: 제조사 묶음 + 오른쪽 금액 칸. 비회원도 들어온다
export default function CartView() {
  const router = useRouter();
  const { data: cart, error, isPending, refetch } = useCart();
  const { data: me, isPending: meLoading } = useMe();
  const changeQty = useChangeCartQty();
  const remove = useRemoveFromCart();
  // 고르기를 푼 줄. 처음에는 고를 수 있는 줄이 모두 골라져 있다
  const [unpicked, setUnpicked] = useState<Set<number>>(new Set());
  // 수량 바꾸기·빼기가 실패한 줄과 문구 (id 0 은 [선택 삭제])
  const [rowError, setRowError] = useState<{ id: number; message: string } | null>(null);

  // 담당자·관리자는 장바구니를 쓰지 않는다. 화면이 있다는 것도 드러내지 않는다
  if (error instanceof ApiError && error.code === "CART_STAFF_NOT_ALLOWED") notFound();
  if (isPending)
    return (
      <Frame>
        <StatusView message="불러오는 중…" />
      </Frame>
    );
  if (error)
    return (
      <Frame>
        <ErrorView message="장바구니를 불러오지 못했습니다." onRetry={() => refetch()} />
      </Frame>
    );

  const items = cart.items;
  if (items.length === 0)
    return (
      <Frame>
        <div className="border-t-2 border-b border-t-black border-b-[#ebebeb] py-[100px] text-center text-[#666]">
          <p className="mb-5 text-base">장바구니에 담긴 상품이 없습니다.</p>
          <Link
            href="/product/new"
            className={cn(
              storeButtonClass({ variant: "line", size: "sm" }),
              "h-[34px] px-3 text-[13px]",
            )}
          >
            신제품 보러 가기
          </Link>
        </div>
      </Frame>
    );

  const pickable = items.filter(isPickable);
  const picked = pickable.filter((item) => !unpicked.has(item.productOptionId));
  const pickedIds = new Set(picked.map((item) => item.productOptionId));
  const summary = summarize(picked);

  const setPicked = (ids: number[], on: boolean) =>
    setUnpicked((current) => {
      const next = new Set(current);
      ids.forEach((id) => (on ? next.delete(id) : next.add(id)));
      return next;
    });

  const changeTo = (item: CartDto.Item, quantity: number) => {
    setRowError(null);
    changeQty.mutate(
      { productOptionId: item.productOptionId, quantity },
      {
        onError: (failure) => {
          const result = cartAddError(failure);
          setRowError({ id: item.productOptionId, message: result.staff ? "" : result.message });
        },
      },
    );
  };

  const removeIds = (ids: number[], errorId: number) => {
    setRowError(null);
    remove.mutate(ids, {
      onError: (failure) => setRowError({ id: errorId, message: toApiError(failure).message }),
    });
  };

  const order = () => {
    if (!me) {
      router.push(`/login?redirect=${encodeURIComponent("/cart")}`);
      return;
    }
    router.push(
      `/order/checkout?optionIds=${picked.map((item) => item.productOptionId).join(",")}`,
    );
  };

  return (
    <Frame>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <div>
          <div className="flex items-center justify-between border-b border-[#ebebeb] pb-3.5 text-sm">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className={CHECK_CLASS}
                checked={pickable.length > 0 && picked.length === pickable.length}
                disabled={pickable.length === 0}
                onChange={(event) =>
                  setPicked(
                    pickable.map((item) => item.productOptionId),
                    event.target.checked,
                  )
                }
              />
              전체 선택 ({picked.length}/{pickable.length})
            </label>
            <button
              type="button"
              disabled={picked.length === 0 || remove.isPending}
              onClick={() => removeIds([...pickedIds], 0)}
              className="h-[34px] rounded-[4px] border border-[#ddd] bg-white px-3 text-black disabled:cursor-default disabled:text-[#c4c4c4]"
            >
              선택 삭제
            </button>
          </div>
          {rowError?.id === 0 && <StoreFieldMessage>{rowError.message}</StoreFieldMessage>}

          {groupByManufacturer(items).map(({ manufacturer, rows }) => {
            const groupPickable = rows.filter(isPickable).map((item) => item.productOptionId);
            return (
              <section key={manufacturer} className="border-[#ebebeb] py-[18px] [&+&]:border-t">
                <div className="mb-4 flex items-center gap-3.5">
                  <input
                    type="checkbox"
                    aria-label={`${manufacturer} 고르기`}
                    className={CHECK_CLASS}
                    checked={
                      groupPickable.length > 0 && groupPickable.every((id) => pickedIds.has(id))
                    }
                    disabled={groupPickable.length === 0}
                    onChange={(event) => setPicked(groupPickable, event.target.checked)}
                  />
                  <b className="text-lg">{manufacturer}</b>
                </div>
                {rows.map((item) => (
                  <CartRow
                    key={item.productOptionId}
                    item={item}
                    picked={pickedIds.has(item.productOptionId)}
                    onPick={(on) => setPicked([item.productOptionId], on)}
                    onQty={(quantity) => changeTo(item, quantity)}
                    onRemove={() => removeIds([item.productOptionId], item.productOptionId)}
                    busy={changeQty.isPending || remove.isPending}
                    error={rowError?.id === item.productOptionId ? rowError.message : null}
                  />
                ))}
              </section>
            );
          })}
        </div>
        <aside className="lg:sticky lg:top-4">
          <PriceSummary title="구매 금액" totalLabel="총 구매 금액" summary={summary} />
          <button
            type="button"
            disabled={picked.length === 0 || meLoading}
            onClick={order}
            className="mt-4 flex h-[52px] w-full items-center justify-center gap-1.5 rounded-[4px] bg-black text-[15px] font-semibold whitespace-nowrap text-white disabled:cursor-default disabled:bg-[#e2e2e2] disabled:text-[#a3a3a3]"
          >
            {picked.length === 0 ? (
              "상품을 선택해 주세요"
            ) : (
              <>
                {summary.discount > 0 && (
                  <s className="font-normal text-[#8a8a8a]">{formatPrice(summary.listTotal)}</s>
                )}
                {formatPrice(summary.saleTotal)} 구매하기 ({summary.count}개)
              </>
            )}
          </button>
        </aside>
      </div>
    </Frame>
  );
}

// 제품 상세와 같은 1050px 가운데 + 가운데 제목
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1050px] px-4 pt-10 pb-20">
      <h1 className="mb-7 text-center text-[28px] font-bold">장바구니</h1>
      {children}
    </div>
  );
}

interface RowProps {
  item: CartDto.Item;
  picked: boolean;
  onPick: (on: boolean) => void;
  onQty: (quantity: number) => void;
  onRemove: () => void;
  busy: boolean;
  error: string | null;
}

// 품목: 체크 · 이미지 · 이름·규격/수량·판매 구분·금액 · [✕], 아래 회색 칸에 수량
function CartRow({ item, picked, onPick, onQty, onRemove, busy, error }: RowProps) {
  const off = !item.purchasable;
  const over = !off && item.quantity > item.maxQty;
  const href = `/product/${item.productId}`;

  return (
    <div className="relative grid grid-cols-[20px_64px_minmax(0,1fr)] gap-x-2.5 pb-[18px] last:pb-0 md:grid-cols-[20px_80px_minmax(0,1fr)] md:gap-x-3.5 [&+&]:border-t [&+&]:border-[#f2f2f2] [&+&]:pt-[18px]">
      <input
        type="checkbox"
        aria-label="고르기"
        className={cn(CHECK_CLASS, "self-center")}
        checked={picked}
        disabled={!isPickable(item)}
        onChange={(event) => onPick(event.target.checked)}
      />
      <Link
        href={href}
        className={cn(
          "grid h-[78px] w-16 place-items-center overflow-hidden rounded-[4px] bg-[#f5f5f5] text-[#b5b5b5] md:h-24 md:w-20",
          off && "opacity-45",
        )}
      >
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt="" className="size-full object-cover" />
        ) : (
          <Refrigerator className="w-[55%]" strokeWidth={1.5} aria-hidden />
        )}
      </Link>
      <div className="min-w-0 pr-5">
        <Link href={href} className={cn("text-[15px] leading-[1.45]", off && "opacity-45")}>
          {item.productName}
        </Link>
        <div
          className={cn(
            "mt-0.5 mb-1.5 truncate text-[13px] text-[#8a8a8a] tabular-nums md:text-sm",
            off && "opacity-45",
          )}
        >
          {formatCartSpec(item.spec)} / {item.quantity}개
        </div>
        <SalesTypeBadge salesType={item.salesType} />
        {off ? (
          <b className="mt-1.5 block text-sm font-medium text-[#8a8a8a]">구매할 수 없음</b>
        ) : (
          <>
            {item.listPrice > item.salePrice && (
              <s className="mt-1.5 block text-sm text-[#a3a3a3]">
                {formatPrice(item.listPrice * item.quantity)}
              </s>
            )}
            <b className="block text-base tabular-nums">
              {formatPrice(item.salePrice * item.quantity)}
            </b>
          </>
        )}
      </div>
      <button
        type="button"
        aria-label="빼기"
        disabled={busy}
        onClick={onRemove}
        className="absolute top-[-4px] right-[-6px] grid size-7 place-items-center text-[#333] [div+div>&]:top-3.5"
      >
        <X className="size-[18px]" strokeWidth={1.5} />
      </button>
      {!off && (
        <div className="col-start-2 col-end-[-1] mt-3 flex flex-wrap items-center gap-3 rounded-[4px] bg-[#f5f5f5] px-3 py-2 text-[13px] text-[#555]">
          <span>수량</span>
          <span className="inline-flex h-8 items-center rounded-[4px] border border-[#dddfe1] bg-white">
            <button
              type="button"
              aria-label="수량 빼기"
              disabled={item.quantity <= 1 || busy}
              onClick={() => onQty(item.quantity - 1)}
              className="size-[30px] text-lg text-[#333] disabled:text-[#ccc]"
            >
              −
            </button>
            <span className="min-w-8 text-center tabular-nums">{item.quantity}</span>
            <button
              type="button"
              aria-label="수량 더하기"
              disabled={item.quantity >= item.maxQty || busy}
              onClick={() => onQty(item.quantity + 1)}
              className="size-[30px] text-lg text-[#333] disabled:text-[#ccc]"
            >
              +
            </button>
          </span>
          {over && (
            <p className="text-xs text-store-danger">
              남은 수량 {item.maxQty}개 - 수량을 줄여 주세요
            </p>
          )}
          {error && <p className="text-xs text-store-danger">{error}</p>}
        </div>
      )}
      {off && error && (
        <div className="col-start-2 col-end-[-1]">
          <StoreFieldMessage>{error}</StoreFieldMessage>
        </div>
      )}
    </div>
  );
}
