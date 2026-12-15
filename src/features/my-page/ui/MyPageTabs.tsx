"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib";

// 견적은 고객센터에 있어 탭이 없다. 주문 내역은 그 화면을 만들 때, 설계 요청은 그 기능 때 연다 (흐리게 자리만)
const TABS = [
  { label: "내 정보", href: "/my", ready: true },
  { label: "주문 내역", href: "/my/order", ready: false },
  { label: "배송지 관리", href: "/my/address", ready: true },
  { label: "설계 요청", href: "/my/design", ready: false },
];

// 주문 상세처럼 아래 주소도 그 탭이 켜진 채로 둔다. 내 정보(/my)는 그 주소만
const isCurrent = (pathname: string, href: string) =>
  href === "/my" ? pathname === href : pathname.startsWith(href);

const TAB_CLASS = "shrink-0 py-3 text-[15px] whitespace-nowrap";

// 가로 탭. 칸이 모자라면 줄을 바꾸지 않고 탭 줄만 가로로 넘긴다
export default function MyPageTabs() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="마이페이지"
      className="mb-7 flex gap-6 overflow-x-auto border-b border-[#e0e0e0] [scrollbar-width:none]"
    >
      {TABS.map((tab) => {
        if (!tab.ready)
          return (
            <span key={tab.href} aria-disabled className={cn(TAB_CLASS, "text-[#ccc]")}>
              {tab.label}
            </span>
          );
        const current = isCurrent(pathname, tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              TAB_CLASS,
              current ? "font-bold text-black shadow-[inset_0_-2px_0_#000]" : "text-[#888]",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
