"use client";

import Link from "next/link";
import { cn } from "@/shared/lib";

const MENU: { href: string; label: string; match?: string }[] = [
  { href: "/product/new", label: "신제품" },
  { href: "/product/stock", label: "재고·중고품" },
  { href: "/support/notice", label: "고객센터", match: "/support" },
];

// 지금 화면의 메뉴는 흰색 굵게, 나머지는 옅은 흰색
interface Props {
  activePath?: string;
}

export default function StoreNav({ activePath }: Props) {
  return (
    <nav aria-label="주 메뉴" className="flex h-full items-center">
      {MENU.map((item) => {
        const active = activePath?.startsWith(item.match ?? item.href) ?? false;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-full items-center px-1 whitespace-nowrap text-xs max-[780px]:text-[11px] xl:px-2 xl:text-base",
              active ? "font-bold text-white" : "font-medium text-white/80",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
