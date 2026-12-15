"use client";

import { Refrigerator } from "lucide-react";
import { cn } from "@/shared/lib";
import { Dialog, storeButtonClass } from "@/shared/ui";
import { useCartNoticeStore } from "../model/cartNoticeStore";

// 쇼핑몰에 한 번 붙인다. 담은 뒤 오른쪽 위 알림(머리글이 스크롤되므로 화면에 고정)과 담당자 담기 막힘 창
export default function CartNotices() {
  const { added, staffBlocked, closeStaffBlocked } = useCartNoticeStore();

  return (
    <>
      {added && (
        <div
          role="status"
          className="fixed top-4 right-4 z-30 flex w-[304px] items-center gap-3 border border-[#ddd] bg-white px-4 py-3 text-sm text-[#333] shadow-[0_2px_8px_rgba(0,0,0,.12)]"
        >
          <span className="grid h-[60px] w-[46px] flex-none place-items-center overflow-hidden bg-[#f5f5f5] text-[#a3a3a3]">
            {added.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={added.imageUrl} alt="" className="size-full object-cover" />
            ) : (
              <Refrigerator className="w-[70%]" strokeWidth={1.5} aria-hidden />
            )}
          </span>
          <p className="min-w-0 leading-normal">
            <span className="block truncate text-[#999]">
              {added.manufacturer} · {added.name}
            </span>
            장바구니에 상품을 담았습니다.
          </p>
        </div>
      )}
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
