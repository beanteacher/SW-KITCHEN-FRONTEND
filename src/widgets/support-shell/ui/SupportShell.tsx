"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib";

// 공지사항·자주 묻는 질문은 고객센터 기능 때 연다
const MENU = [
  { label: "공지사항", href: null },
  { label: "자주 묻는 질문", href: null },
  { label: "견적 문의", href: "/support/estimate" },
];

// 고객센터 틀: 제품 목록과 같은 1440 + 왼쪽 220 메뉴. 견적 문의·요청·상세·접수 완료가 모두 이 안에 있다
export default function SupportShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-5 pt-4 pb-20 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav
        aria-label="고객센터"
        className="flex gap-4 overflow-x-auto lg:sticky lg:top-4 lg:block lg:self-start"
      >
        <b className="hidden pt-1 pb-2.5 text-xl leading-[normal] font-bold lg:block">고객센터</b>
        {MENU.map((item, index) =>
          item.href ? (
            <Link
              key={item.label}
              href={item.href}
              aria-current={pathname.startsWith(item.href) ? "page" : undefined}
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
      {/* 고객센터 화면은 브라우저 기본 줄 높이를 쓴다 */}
      <div className="min-w-0 pt-6 leading-[normal]">{children}</div>
    </div>
  );
}
