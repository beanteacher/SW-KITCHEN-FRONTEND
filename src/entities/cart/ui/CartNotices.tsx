"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ChevronRight, Refrigerator } from "lucide-react";
import { cn } from "@/shared/lib";
import { Dialog, storeButtonClass } from "@/shared/ui";
import {
  closeCartAdded,
  setCartNoticeFocused,
  setCartNoticeHovered,
  useCartNoticeStore,
} from "../model/cartNoticeStore";

// 쇼핑몰에 한 번 붙인다. 담은 뒤 오른쪽 위 알림(머리글이 스크롤되므로 화면에 고정)과 담당자 담기 막힘 창
export default function CartNotices() {
  const { added, visible, sequence, staffBlocked, closeStaffBlocked } = useCartNoticeStore();
  useEffect(() => closeCartAdded, []);

  return (
    <>
      <div role="status" className="fixed top-16 right-4 z-30 pointer-events-none">
        <Link
          href="/cart"
          prefetch={false}
          inert={!visible}
          aria-hidden={!visible}
          onClick={closeCartAdded}
          onMouseEnter={() => setCartNoticeHovered(true)}
          onMouseLeave={() => setCartNoticeHovered(false)}
          onFocus={() => setCartNoticeFocused(true)}
          onBlur={() => setCartNoticeFocused(false)}
          className={cn(
            "flex w-[min(340px,calc(100vw-32px))] items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_8px_32px_rgba(0,0,0,0.12)] ring-1 ring-ink hover:bg-neutral-50",
            "transition-[opacity,translate,scale,background-color,visibility] ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:active:scale-[0.98] motion-reduce:transition-[opacity,visibility]",
            visible
              ? "pointer-events-auto opacity-100 duration-200"
              : "invisible opacity-0 duration-150 motion-safe:-translate-y-2",
          )}
        >
          <span className="grid size-12 flex-none place-items-center overflow-hidden rounded-lg bg-[#f5f5f5] text-[#a3a3a3]">
            {added?.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={added.imageUrl} alt="" className="size-full object-cover" />
            ) : (
              <Refrigerator className="w-[60%]" strokeWidth={1.5} aria-hidden />
            )}
          </span>
          <span key={sequence} className="min-w-0 flex-1 leading-normal">
            <span className="block text-sm font-bold text-ink">
              {added && "장바구니에 상품을 담았습니다."}
            </span>
            <span className="block truncate text-[13px] text-[#565e67]">{added?.title}</span>
          </span>
          <ChevronRight className="size-5 flex-none text-gray-400" aria-hidden />
        </Link>
      </div>
      <Dialog
        variant="store"
        open={staffBlocked}
        onClose={closeStaffBlocked}
        title="담기 불가"
        titleClassName="text-danger"
        actions={
          <button
            type="button"
            onClick={closeStaffBlocked}
            className={cn(storeButtonClass({ size: "sm" }), "px-6")}
          >
            확인
          </button>
        }
      >
        담당자·관리자 계정은 장바구니를 쓰지 않습니다. 고객 계정으로 로그인해 주세요.
      </Dialog>
    </>
  );
}
