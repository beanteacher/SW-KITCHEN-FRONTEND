"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  type ProductListFilters,
  parseProductListFilters,
  toProductListQuery,
} from "../lib/productListFilters";

// 검색어·분류·판매 구분·페이지를 주소에 남긴다. 수정하고 돌아와도 같은 목록이 보인다
export function useProductListSearchParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = parseProductListFilters(searchParams);
  const queryString = searchParams.toString();
  const pending = useRef<ProductListFilters | null>(null);

  // 주소가 바뀌면 뒤로 가기를 포함해 주소의 조건을 다시 따른다
  useEffect(() => {
    pending.current = null;
  }, [queryString]);

  const hrefWith = (next: Partial<ProductListFilters>) => {
    const query = toProductListQuery({ ...filters, ...next });
    return query ? `${pathname}?${query}` : pathname;
  };

  // 조건을 바꾸면 1페이지부터 다시 본다
  const applyFilters = (next: Partial<Omit<ProductListFilters, "page">>) => {
    pending.current = { ...(pending.current ?? filters), ...next, page: 1 };
    router.push(hrefWith(pending.current), { scroll: false });
  };

  const resetFilters = () => {
    pending.current = parseProductListFilters(new URLSearchParams());
    router.push(pathname, { scroll: false });
  };

  return { filters, hrefWith, applyFilters, resetFilters };
}
