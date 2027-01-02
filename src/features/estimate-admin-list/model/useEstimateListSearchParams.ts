"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { usePendingFilters } from "@/shared/lib";
import {
  type EstimateListFilters,
  parseEstimateListFilters,
  toEstimateListQuery,
} from "../lib/estimateListFilters";

// 검색 조건·정렬·페이지를 주소에 남긴다
export function useEstimateListSearchParams(isAdmin: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseEstimateListFilters(searchParams, isAdmin);
  const mergeFilters = usePendingFilters(filters, searchParams.toString());

  const hrefWith = (next: Partial<EstimateListFilters>) => {
    const query = toEstimateListQuery({ ...filters, ...next });
    return query ? `${pathname}?${query}` : pathname;
  };
  const push = (next: Partial<EstimateListFilters>) =>
    router.push(hrefWith(mergeFilters(next)), { scroll: false });

  return {
    filters,
    hrefWith,
    // 검색·정렬을 바꾸면 1페이지부터 다시 본다
    search: (next: Omit<EstimateListFilters, "orderBy" | "page">) =>
      push({ ...next, keyword: next.keyword.trim(), page: 1 }),
    sort: (orderBy: EstimateListFilters["orderBy"]) => push({ orderBy, page: 1 }),
    reset: () =>
      push({
        keyword: "",
        sido: "",
        sigungu: "",
        status: null,
        staffId: null,
        from: "",
        to: "",
        page: 1,
      }),
  };
}
