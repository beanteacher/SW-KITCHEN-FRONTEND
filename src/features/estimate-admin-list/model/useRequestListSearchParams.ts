"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { usePendingFilters } from "@/shared/lib";
import {
  DEFAULT_ORDER,
  type RequestTab,
  type RequestListFilters,
  parseListFilters,
  toListQuery,
} from "../lib/requestListFilters";

// 탭·검색어·지역·정렬·페이지를 주소에 남긴다
export function useRequestListSearchParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseListFilters(searchParams);
  const mergeFilters = usePendingFilters(filters, searchParams.toString());

  const hrefWith = (next: Partial<RequestListFilters>) => {
    const query = toListQuery({ ...filters, ...next });
    return query ? `${pathname}?${query}` : pathname;
  };

  const push = (next: Partial<RequestListFilters>) =>
    router.push(hrefWith(mergeFilters(next)), { scroll: false });

  // 탭을 바꾸면 검색 조건은 두고 정렬·페이지는 그 탭의 처음으로
  const tabHref = (tab: RequestTab) => hrefWith({ tab, orderBy: DEFAULT_ORDER[tab], page: 1 });

  // 검색·정렬을 바꾸면 1페이지부터 다시 본다
  const search = (next: Pick<RequestListFilters, "keyword" | "sido" | "sigungu">) =>
    push({ ...next, keyword: next.keyword.trim(), page: 1 });

  const sort = (orderBy: RequestListFilters["orderBy"]) => push({ orderBy, page: 1 });

  // 탭은 그대로 두고 조건만 처음으로
  const reset = () =>
    push({ keyword: "", sido: "", sigungu: "", orderBy: DEFAULT_ORDER[filters.tab], page: 1 });

  return { filters, hrefWith, tabHref, search, sort, reset };
}
