"use client";

import Link from "next/link";
import type { AuthDto } from "@/features/auth";
import { cn } from "@/shared/lib";
import { findActiveHref } from "../lib/activeMenu";

interface MenuItem {
  href: string;
  label: string;
  // 관리자에게만 보인다 (실제로 막는 건 서버다)
  adminOnly?: boolean;
  // 옆에 빨간 동그라미로 개수를 붙인다
  countOf?: "requested" | "paid" | "claims" | "inquiries";
}

// 메뉴 묶음. 다른 기능을 만들면 묶음을 더한다
const MENU_GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: "제품",
    items: [
      { href: "/admin/product", label: "제품 관리" },
      { href: "/admin/category", label: "분류 관리" },
    ],
  },
  {
    title: "견적",
    items: [
      { href: "/admin/estimate/request", label: "견적 요청", countOf: "requested" },
      { href: "/admin/estimate", label: "견적서" },
      { href: "/admin/estimate/all", label: "전체 견적", adminOnly: true },
    ],
  },
  {
    title: "주문",
    items: [
      { href: "/admin/order", label: "주문 관리", countOf: "paid" },
      { href: "/admin/order-claim", label: "반품·교환 관리", countOf: "claims" },
    ],
  },
  {
    title: "고객센터",
    items: [
      { href: "/admin/inquiry", label: "문의 관리", countOf: "inquiries" },
      { href: "/admin/article", label: "공지·FAQ 관리" },
    ],
  },
  {
    title: "회원",
    items: [
      { href: "/admin/member", label: "회원 목록" },
      { href: "/admin/staff", label: "직원 계정", adminOnly: true },
    ],
  },
];

const ALL_HREFS = MENU_GROUPS.flatMap((group) => group.items.map((item) => item.href));

interface Props {
  activePath?: string;
  role?: AuthDto.Role;
  // 아무도 맡지 않은 견적 요청 수
  requestedCount?: number;
  // 결제 완료(배송 준비할) 주문 수
  paidCount?: number;
  // 처리하지 않은 반품·교환 신청 수
  claimCount?: number;
  // 답변을 기다리는 문의 수
  waitingInquiryCount?: number;
}

// 고른 메뉴는 회색 바탕 + 굵게 + 왼쪽 검정 막대
export default function AdminMenu({
  activePath,
  role,
  requestedCount,
  paidCount,
  claimCount,
  waitingInquiryCount,
}: Props) {
  const activeHref = findActiveHref(activePath, ALL_HREFS);
  const counts = {
    requested: requestedCount,
    paid: paidCount,
    claims: claimCount,
    inquiries: waitingInquiryCount,
  };

  return (
    <nav aria-label="관리 메뉴">
      {MENU_GROUPS.map((group) => (
        <div key={group.title} className="[&+&]:mt-3">
          <p className="px-5 py-2 text-xs leading-[normal] font-semibold text-admin-muted">
            {group.title}
          </p>
          <ul>
            {group.items
              .filter((item) => !item.adminOnly || role === "ADMIN")
              .map((item) => {
                const active = item.href === activeHref;
                const count = item.countOf ? counts[item.countOf] : undefined;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block px-5 py-2.5 text-sm leading-[normal]",
                        active
                          ? "bg-admin-cell-vline font-bold text-black shadow-[inset_3px_0_0_var(--color-ink)]"
                          : "text-admin-text hover:bg-gray-50",
                      )}
                    >
                      {item.label}
                      {!!count && <CountBadge count={count} />}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

// 0 이면 붙이지 않는다
function CountBadge({ count }: { count: number }) {
  return (
    <span className="ml-1 inline-block h-[18px] min-w-[18px] rounded-[9px] bg-admin-error px-[5px] text-center align-[1px] text-[11px] leading-[18px] font-bold text-white">
      <span className="sr-only">대기 </span>
      {count > 99 ? "99+" : count}
      <span className="sr-only">건</span>
    </span>
  );
}
