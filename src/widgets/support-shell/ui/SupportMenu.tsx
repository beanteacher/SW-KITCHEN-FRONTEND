"use client";

import Link from "next/link";
import { useMe } from "@/features/auth";
import { cn } from "@/shared/lib";

const MENU = [
  { label: "공지사항", href: "/support/notice" },
  { label: "자주 묻는 질문", href: "/support/faq" },
  { label: "견적 문의", href: "/support/estimate" },
];

interface Props {
  // 비어 있으면 고른 메뉴 없이 그린다 (주소를 읽기 전)
  pathname?: string;
}

// 고객센터 왼쪽 메뉴. 넓은 화면은 세로, 좁은 화면은 위 한 줄
export default function SupportMenu({ pathname }: Props) {
  const { data: me } = useMe();
  const items = me?.role === "CUSTOMER" ? MENU : MENU.slice(0, 2);
  return (
    <nav
      aria-label="고객센터"
      className="flex gap-4 overflow-x-auto lg:sticky lg:top-4 lg:block lg:self-start"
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
