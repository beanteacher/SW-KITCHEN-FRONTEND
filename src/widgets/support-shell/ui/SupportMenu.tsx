"use client";

import Link from "next/link";
import { cn } from "@/shared/lib";

// 공지사항·자주 묻는 질문은 고객센터 기능 때 연다
const MENU = [
  { label: "공지사항", href: null },
  { label: "자주 묻는 질문", href: null },
  { label: "견적 문의", href: "/support/estimate" },
];

interface Props {
  // 비어 있으면 고른 메뉴 없이 그린다 (주소를 읽기 전)
  pathname?: string;
}

// 고객센터 왼쪽 메뉴. 넓은 화면은 세로, 좁은 화면은 위 한 줄
export default function SupportMenu({ pathname }: Props) {
  return (
    <nav
      aria-label="고객센터"
      className="flex gap-4 overflow-x-auto lg:sticky lg:top-4 lg:block lg:self-start"
    >
      <b className="hidden pt-1 pb-2.5 text-2xl leading-[normal] font-bold lg:block">고객센터</b>
      {MENU.map((item, index) =>
        item.href ? (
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
        ) : (
          <span
            key={item.label}
            className={cn(
              "block py-3 text-[15px] leading-[normal] whitespace-nowrap text-[#c4c4c4]",
              index > 0 && "lg:border-t lg:border-[#f0f0f0]",
            )}
          >
            {item.label}
            <small className="ml-1.5 text-xs">준비 중</small>
          </span>
        ),
      )}
    </nav>
  );
}
