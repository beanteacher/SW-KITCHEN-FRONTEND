"use client";

import { useCategoryTree } from "@/entities/category";
import type { ProductDto } from "@/entities/product";
import { categorySelection } from "../lib/productListFilters";
import { useProductListSearchParams } from "./useProductListSearchParams";

export const PAGE_SIZE = 20;

// 제품 관리 목록: 주소의 조건을 읽고 찾기 줄·페이지 번호의 동작을 모은다. 목록 읽기·고르기·삭제는 useProductListBody
export function useProductListActions() {
  const { filters, hrefWith, applyFilters, resetFilters } = useProductListSearchParams();
  const { data: tree = [], isError: categoryError, refetch: retryCategories } = useCategoryTree();

  const { bigId, midId, mids } = categorySelection(tree, filters.categoryId);

  const params: ProductDto.AdminSearchParams = {
    keyword: filters.keyword || undefined,
    categoryId: filters.categoryId ?? undefined,
    salesType: filters.salesType ?? undefined,
    page: filters.page,
    size: PAGE_SIZE,
  };
  const isFiltered = Boolean(filters.keyword || filters.categoryId || filters.salesType);

  return {
    filters,
    tree,
    onRetryCategories: categoryError ? retryCategories : undefined,
    bigId,
    midId,
    mids,
    params,
    isFiltered,
    pageHref: (page: number) => hrefWith({ page }),
    handleSearch: (keyword: string) => applyFilters({ keyword: keyword.trim() }),
    // 대분류를 바꾸면 중분류는 "전체"로 돌아간다. 0 은 "전체"
    handleSelectBig: (id: number) => applyFilters({ categoryId: id || null }),
    handleSelectMid: (id: number) => applyFilters({ categoryId: id || bigId }),
    handleSelectSalesType: (salesType: ProductDto.SalesType | null) => applyFilters({ salesType }),
    handleReset: resetFilters,
  };
}
