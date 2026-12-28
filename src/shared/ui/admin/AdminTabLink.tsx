import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib";

interface Props {
  href: string;
  active: boolean;
  // 탭 이름 옆 빨간 굵은 개수. 0 이면 붙이지 않는다
  count?: number;
  children: ReactNode;
}

// 화면 안 탭 하나. 고른 탭은 흰 바탕 + 굵게
export default function AdminTabLink({ href, active, count, children }: Props) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "-mb-px border border-b-0 px-[18px] py-[9px] text-[13px] leading-[normal]",
        active
          ? "border-admin-border bg-white font-bold text-black"
          : "border-transparent text-admin-sub hover:text-ink",
      )}
    >
      {children}
      {!!count && <b className="ml-1 text-admin-error">{count > 99 ? "99+" : count}</b>}
    </Link>
  );
}
