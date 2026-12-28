"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useMe } from "@/features/auth";
import { cn } from "@/shared/lib";

const MENU = [
  { label: "공지사항", href: "/support/notice" },
  { label: "자주 묻는 질문", href: "/support/faq" },
];

// 로그인한 고객에게만 보인다. 비회원·직원에게는 숨긴다
const CUSTOMER_MENU = [
  { label: "견적 문의", href: "/support/estimate" },
  { label: "1:1 문의", href: "/support/inquiry" },
  { label: "주문제작 문의", href: "/support/custom-inquiry" },
];

interface Props {
  // 비어 있으면 고른 메뉴 없이 그린다 (주소를 읽기 전)
  pathname?: string;
}

// 고객센터 왼쪽 메뉴. 넓은 화면은 세로, 좁은 화면은 위 한 줄
export default function SupportMenu({ pathname }: Props) {
  const { data: me } = useMe();
  const items = me?.role === "CUSTOMER" ? [...MENU, ...CUSTOMER_MENU] : MENU;
  const navRef = useRef<HTMLElement>(null);

  // 좁은 화면의 한 줄 메뉴에서 켜진 메뉴가 잘리지 않게 그 자리까지 민다
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (!nav || !active) return;
    nav.scrollLeft = active.offsetLeft + active.offsetWidth - nav.offsetLeft - nav.clientWidth;
  }, [pathname, items.length]);

  return (
    <nav
      ref={navRef}
      aria-label="고객센터"
      className="flex gap-4 overflow-x-auto [scrollbar-width:none] lg:sticky lg:top-4 lg:block lg:self-start"
    >
      <b className="hidden pt-1 pb-2.5 text-2xl leading-[normal] font-bold lg:block">고객센터</b>
      {items.map((item, index) => (
        <Link
          key={item.label}
          href={item.href}
          aria-current={pathname?.startsWith(item.href) ? "page" : undefined}
          className={cn(
            "block py-3 text-[15px] leading-[normal] whitespace-nowrap text-[#555] aria-[current=page]:font-bold aria-[current=page]:text-black",
            index > 0 && "lg:border-t lg:border-[#f0f0f0]",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
