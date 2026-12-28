"use client";

import { useQuery } from "@tanstack/react-query";
import { Refrigerator, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import {
  CartApi,
  cartAddError,
  showCartAdded,
  showCartStaffBlocked,
  useSetCart,
} from "@/entities/cart";
import { ProductApi, productKeys, type ProductDto } from "@/entities/product";
import { formatPrice, useOnLeave } from "@/shared/lib";
import { StoreFieldMessage } from "@/shared/ui";

// 신제품은 재고를 세지 않아 99개까지 고른다
const NEW_MAX_QTY = 99;

const maxOf = (option: ProductDto.Option) => option.visibleQty ?? NEW_MAX_QTY;

interface Props {
  product: ProductDto.Summary;
}

// 카드의 [담기]. 누르면 상품 선택 창을 연다 (컬리형)
export default function AddToCartButton({ product }: Props) {
  const [open, setOpen] = useState(false);
  useOnLeave(() => setOpen(false));
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-full items-center justify-center gap-1 rounded-[4px] border border-[#dfe4eb] bg-white text-base text-[#333]"
      >
        <CartIcon />
        담기
      </button>
      {open && <PickDialog product={product} onClose={() => setOpen(false)} />}
    </>
  );
}

// 상품 선택 창: 옵션마다 치수 · 판매가 · 남은 수량 · 수량 고르기 + [N원 장바구니 담기]
function PickDialog({ product, onClose }: { product: ProductDto.Summary; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  // 옵션(치수·판매가·보이는 수량)은 목록 응답에 없어 창을 열 때 상세를 불러온다
  const { data, isPending, isError } = useQuery({
    queryKey: [...productKeys.all, "detail", product.id],
    queryFn: () => ProductApi.detail(product.id),
  });
  const options = data?.options ?? [];
  // 옵션 id → 고른 수량
  const [picked, setPicked] = useState<Record<number, number>>({});
  const setCart = useSetCart();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // 아직 손대지 않은 옵션: 옵션이 하나뿐이고 살 수 있으면 1, 아니면 0
  const qtyOf = (option: ProductDto.Option) =>
    picked[option.id] ?? (options.length === 1 && maxOf(option) > 0 ? 1 : 0);
  const total = options.reduce((sum, option) => sum + (option.salePrice ?? 0) * qtyOf(option), 0);

  const step = (option: ProductDto.Option, delta: number) => {
    setError(null);
    setPicked((current) => ({ ...current, [option.id]: qtyOf(option) + delta }));
  };

  // 고른 옵션마다 담는다. 하나가 막히면 거기서 멈추고, 이미 담긴 옵션은 고른 수량을 0 으로 되돌린다
  const add = async () => {
    setPending(true);
    setError(null);
    const chosen = options.filter((option) => qtyOf(option) > 0);
    for (const option of chosen) {
      try {
        setCart(await CartApi.add({ productOptionId: option.id, quantity: qtyOf(option) }));
        setPicked((current) => ({ ...current, [option.id]: 0 }));
      } catch (failure) {
        setPending(false);
        const result = cartAddError(failure);
        if (result.staff) {
          onClose();
          showCartStaffBlocked();
          return;
        }
        setError(options.length > 1 ? `${sizeOf(option)} - ${result.message}` : result.message);
        return;
      }
    }
    onClose();
    showCartAdded({
      title: `${product.manufacturer ?? ""} · ${product.name ?? ""}`,
      imageUrl: product.mainImageUrl ?? null,
    });
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={`pick-${product.id}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[min(400px,calc(100vw-32px))] rounded-3xl p-0 text-[#333] backdrop:bg-black/35"
    >
      <div className="flex items-center justify-between px-4 pt-5 pb-3">
        <h2 id={`pick-${product.id}`} className="text-lg font-semibold">
          상품 선택
        </h2>
        <button type="button" aria-label="닫기" onClick={onClose}>
          <X className="size-[22px]" strokeWidth={1.5} />
        </button>
      </div>
      <div className="mx-4 flex items-center gap-3 border-b border-[#eee] pb-4 text-sm">
        <span className="grid size-12 flex-none place-items-center overflow-hidden rounded-md bg-[#f5f5f5] text-[#a3a3a3]">
          {product.mainImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.mainImageUrl} alt="" className="size-full object-cover" />
          ) : (
            <Refrigerator className="w-[60%]" strokeWidth={1.5} aria-hidden />
          )}
        </span>
        <div className="min-w-0">
          <div className="truncate text-[13px] leading-[18px] font-semibold text-black">
            {product.manufacturer}
          </div>
          {product.name}
        </div>
      </div>
      <div className="max-h-[50vh] overflow-auto px-4">
        {isPending && <p className="py-8 text-center text-sm text-[#8a8a8a]">불러오는 중…</p>}
        {isError && (
          <p className="py-8 text-center text-sm text-[#8a8a8a]">상품을 불러오지 못했습니다.</p>
        )}
        {options.map((option) => {
          const qty = qtyOf(option);
          const max = maxOf(option);
          const discounted = (option.salePrice ?? 0) < (option.listPrice ?? 0);
          return (
            <div
              key={option.id}
              className="grid grid-cols-[1fr_auto] items-end gap-x-3 gap-y-1 border-b border-[#f4f4f4] py-4 last:border-b-0"
            >
              <span className="col-span-full text-sm">{sizeOf(option)}</span>
              <span className="text-sm">
                <b className="mr-1.5 text-base font-bold">{formatPrice(option.salePrice ?? 0)}</b>
                {discounted && (
                  <s className="text-[#bcc4cc]">{formatPrice(option.listPrice ?? 0)}</s>
                )}
                {option.visibleQty != null && (
                  <span className="mt-0.5 block text-xs text-[#565e67]">
                    {option.visibleQty ? `남은 수량 ${option.visibleQty}개` : "품절"}
                  </span>
                )}
              </span>
              <span className="flex h-8 items-center rounded-2xl bg-[#f4f4f4]">
                <button
                  type="button"
                  aria-label="빼기"
                  disabled={qty <= 0}
                  onClick={() => step(option, -1)}
                  className="size-8 text-lg text-[#333] disabled:text-[#ccc]"
                >
                  −
                </button>
                <span aria-label="수량" className="min-w-6 text-center text-base font-semibold">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="더하기"
                  disabled={qty >= max}
                  onClick={() => step(option, 1)}
                  className="size-8 text-lg text-[#333] disabled:text-[#ccc]"
                >
                  +
                </button>
              </span>
            </div>
          );
        })}
      </div>
      {error && (
        <div className="px-4">
          <StoreFieldMessage>{error}</StoreFieldMessage>
        </div>
      )}
      <button
        type="button"
        disabled={total === 0 || pending}
        onClick={add}
        className="m-3 block h-14 w-[calc(100%-24px)] rounded-xl bg-[#1a1b1f] text-base font-semibold text-white disabled:cursor-default disabled:bg-[#ddd]"
      >
        {total > 0 && `${formatPrice(total)} `}장바구니 담기
      </button>
    </dialog>
  );
}

// 1200×600×800 mm
const sizeOf = ({ widthMm, depthMm, heightMm }: ProductDto.Option) =>
  `${widthMm}×${depthMm}×${heightMm} mm`;

function CartIcon() {
  return (
    <svg
      viewBox="0 0 18 18"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M1.5 2.7h2.4l1.9 7.9h7.9l1.6-6.2H4.9" />
      <circle cx="12.9" cy="13.8" r="1.1" />
      <circle cx="6.5" cy="13.8" r="1.1" />
    </svg>
  );
}
