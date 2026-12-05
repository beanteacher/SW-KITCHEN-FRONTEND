import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib";

// 화면 안 탭 하나. 고른 탭은 흰 바탕 + 굵게
export function TabLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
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
    </Link>
  );
}

// 표 안 가운데 상태 글 (불러오는 중·없음·오류)
export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} role="status" className="py-20 text-center text-admin-sub">
        {children}
      </td>
    </tr>
  );
}
