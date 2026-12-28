"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { usePendingFilters } from "@/shared/lib";
import {
  type AllListFilters,
  ALL_STATUSES,
  parseAllListFilters,
  toAllListQuery,
} from "../lib/allListFilters";

// 검색 조건·정렬·페이지를 주소에 남긴다
export function useAllListSearchParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseAllListFilters(searchParams);
  const mergeFilters = usePendingFilters(filters, searchParams.toString());

  const hrefWith = (next: Partial<AllListFilters>) => {
    const query = toAllListQuery({ ...filters, ...next });
    return query ? `${pathname}?${query}` : pathname;
  };
  const push = (next: Partial<AllListFilters>) =>
    router.push(hrefWith(mergeFilters(next)), { scroll: false });

  return {
    filters,
    hrefWith,
    // 검색·정렬을 바꾸면 1페이지부터 다시 본다
    search: (next: Omit<AllListFilters, "orderBy" | "page">) =>
      push({ ...next, keyword: next.keyword.trim(), page: 1 }),
    sort: (orderBy: AllListFilters["orderBy"]) => push({ orderBy, page: 1 }),
    reset: () =>
      push({
        keyword: "",
        sido: "",
        sigungu: "",
        statuses: ALL_STATUSES,
        staffId: null,
        from: "",
        to: "",
        page: 1,
      }),
  };
}
