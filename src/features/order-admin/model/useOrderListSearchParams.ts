"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  type OrderListFilters,
  type OrderTab,
  parseOrderListFilters,
  toOrderListQuery,
} from "../lib/orderListFilters";

// 탭·검색어·주문 기간·페이지를 주소에 남긴다
export function useOrderListSearchParams() {
  const router = useRouter();
  const pathname = usePathname();
  const filters = parseOrderListFilters(useSearchParams());

  const hrefWith = (next: Partial<OrderListFilters>) => {
    const query = toOrderListQuery({ ...filters, ...next });
    return query ? `${pathname}?${query}` : pathname;
  };

  const push = (next: Partial<OrderListFilters>) => router.push(hrefWith(next), { scroll: false });

  // 탭을 바꾸면 검색 조건은 두고 1페이지로
  const tabHref = (tab: OrderTab) => hrefWith({ tab, page: 1 });

  const search = (next: Pick<OrderListFilters, "keyword" | "from" | "to">) =>
    push({ ...next, keyword: next.keyword.trim(), page: 1 });

  // 탭은 그대로 두고 조건만 처음으로
  const reset = () => push({ keyword: "", from: "", to: "", page: 1 });

  return { filters, hrefWith, tabHref, search, reset };
}
