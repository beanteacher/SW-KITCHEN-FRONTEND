"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMe } from "@/features/auth";
import { useCart } from "@/entities/cart";
import { toApiError } from "@/shared/api";
import { cn } from "@/shared/lib";

// 지금 주소를 읽어 넘긴다 (머리글이 Suspense 로 감싼다)
export function HeaderCartLinkWithPath() {
  return <HeaderCartLink pathname={usePathname()} />;
}

// [장바구니]. 담당자·관리자는 장바구니를 쓰지 않아 두지 않는다. 장바구니 화면에서는 굵게
export default function HeaderCartLink({ pathname }: { pathname: string | null }) {
  const { data: me, error, isPending } = useMe();
  const enabled = !isPending && (me ? me.role === "CUSTOMER" : toApiError(error).status === 401);
  const cart = useCart(enabled);
  const count = enabled && cart.isSuccess ? cart.data.items.length : 0;
  if (me && me.role !== "CUSTOMER") return null;
  const current = pathname === "/cart";

  return (
    <Link
      href="/cart"
      aria-label={count ? `장바구니 ${count}개` : undefined}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex h-full items-center px-1 whitespace-nowrap text-xs max-[780px]:text-[11px] xl:px-1.5 xl:text-sm",
        current ? "font-bold text-white" : "font-medium text-white/80",
      )}
    >
      <svg viewBox="0 0 16 16" fill="none" className="mr-0.5 hidden size-4 xl:block" aria-hidden>
        <path
          d="M6 6V4a2 2 0 1 1 4 0v2M12.8 6.3v6.6a.3.3 0 0 1-.3.3h-9a.3.3 0 0 1-.3-.3V6.3a.3.3 0 0 1 .3-.3h9a.3.3 0 0 1 .3.3Z"
          stroke="currentColor"
        />
      </svg>
      장바구니
      {count > 0 && (
        <span className="ml-1 inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-ink tabular-nums">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
