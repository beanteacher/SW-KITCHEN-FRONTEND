"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib";

// 견적은 고객센터에 있어 탭이 없다. 설계 요청은 그 기능 때 연다 (흐리게 자리만)
const TABS = [
  { label: "내 정보", href: "/my", ready: true },
  { label: "주문 내역", href: "/my/order", ready: true },
  { label: "배송지 관리", href: "/my/address", ready: true },
  { label: "설계 요청", href: "/my/design", ready: false },
];

// 주문 상세처럼 아래 주소도 그 탭이 켜진 채로 둔다. 내 정보(/my)는 그 주소만
const isCurrent = (pathname: string | null, href: string) =>
  pathname !== null && (href === "/my" ? pathname === href : pathname.startsWith(href));

const TAB_CLASS = "shrink-0 py-3 text-[15px] whitespace-nowrap";

// 지금 주소를 읽어 켜진 탭을 정한다 (레이아웃이 Suspense 로 감싼다)
export function MyPageTabsWithPath() {
  return <MyPageTabs pathname={usePathname()} />;
}

// 가로 탭. 칸이 모자라면 줄을 바꾸지 않고 탭 줄만 가로로 넘긴다. 주소를 모르는 동안(pathname null)은 켜진 탭 없이 그린다
export default function MyPageTabs({ pathname }: { pathname: string | null }) {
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
