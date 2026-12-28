"use client";

import { useState } from "react";
import { useCategoryTree } from "@/entities/category";
import { type ProductDto, useAdminProducts } from "@/entities/product";
import { formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import { AdminButton, AdminCheckbox } from "@/shared/ui/admin";
import { optionBlockReason } from "../lib/optionPick";
import { categorySelection, type ProductListFilters } from "../lib/productListFilters";
import { PAGE_SIZE } from "../model/useProductListActions";
import { TableMessage } from "./ProductListPanel";
import ProductListTable from "./ProductListTable";
import ProductSearchBox from "./ProductSearchBox";

export interface PickedOption {
  product: ProductDto.AdminSummary;
  option: ProductDto.AdminSummaryOption;
}

interface Props {
  // 이미 품목에 있는 옵션. 고를 수 없고 [추가됨]으로 보인다
  addedOptionIds: ReadonlySet<number>;
  onAdd: (picked: PickedOption[]) => void;
}

const EMPTY_FILTERS: ProductListFilters = {
  keyword: "",
  categoryId: null,
  salesType: null,
  page: 1,
};

// 제품 관리 목록과 같은 검색 조건·표로 상품 코드(옵션)를 골라 넣는다. 조건·페이지는 이 안에서만 바뀐다
export default function ProductOptionPicker({ addedOptionIds, onAdd }: Props) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  // 조건·페이지가 바뀌면 고른 것이 풀린다
  const [picked, setPicked] = useState<Map<number, PickedOption>>(new Map());
  const { data: tree = [], isError: categoryError, refetch: retryCategories } = useCategoryTree();
  const { bigId, midId, mids } = categorySelection(tree, filters.categoryId);
  const { data, isPending, isError, refetch } = useAdminProducts({
    keyword: filters.keyword || undefined,
    categoryId: filters.categoryId ?? undefined,
    salesType: filters.salesType ?? undefined,
    page: filters.page,
    size: PAGE_SIZE,
  });
  const products = data?.content ?? [];
  const pickable = products.flatMap((product) =>
    (product.options ?? [])
      .filter((option) => !optionBlockReason(option, addedOptionIds))
      .map((option) => ({ product, option })),
  );
  const allPicked = pickable.length > 0 && pickable.every(({ option }) => picked.has(option.id));

  const apply = (next: Partial<ProductListFilters>) => {
    setFilters((current) => ({ ...current, page: 1, ...next }));
    setPicked(new Map());
  };
  const toggle = (item: PickedOption) => {
    const next = new Map(picked);
    if (!next.delete(item.option.id)) next.set(item.option.id, item);
    setPicked(next);
  };
  const add = (items: PickedOption[]) => {
    onAdd(items);
    const next = new Map(picked);
    items.forEach(({ option }) => next.delete(option.id));
    setPicked(next);
  };

  const renderList = () => {
    if (isError)
      return (
        <TableMessage
          message="목록을 불러오지 못했습니다."
          action={
            <AdminButton variant="outline" onClick={() => refetch()}>
              다시 시도
            </AdminButton>
          }
        />
      );
    if (isPending) return <TableMessage message="불러오는 중…" />;
    if (products.length === 0)
      return (
        <TableMessage
          message="조건에 맞는 제품이 없습니다."
          action={
            <AdminButton variant="outline" onClick={() => apply(EMPTY_FILTERS)}>
              초기화
            </AdminButton>
          }
        />
      );
    return (
      <>
        <div className="mb-2 flex items-end justify-between">
          <p>
            검색 결과 <b className="text-admin-error">{formatNumber(data.totalElements)}</b>건
          </p>
          <AdminButton
            size="compact"
            disabled={picked.size === 0}
            onClick={() => add([...picked.values()])}
          >
            선택 추가{picked.size > 0 && ` (${picked.size})`}
          </AdminButton>
        </div>
        <ProductListTable
          products={products}
          // 상품 코드마다 고른다
          pickSlot={{
            label: "고르기",
            width: 36,
            per: "option",
            header: (
              <AdminCheckbox
                label="이 페이지에서 고를 수 있는 상품 코드 모두 고르기"
                hideLabel
                checked={allPicked}
                disabled={pickable.length === 0}
                onChange={() =>
                  setPicked(
                    allPicked ? new Map() : new Map(pickable.map((item) => [item.option.id, item])),
                  )
                }
              />
            ),
            cell: (product, option) => {
              const reason = optionBlockReason(option, addedOptionIds);
              return (
                <AdminCheckbox
                  label={`${option.productCode} 고르기`}
                  hideLabel
                  title={reason ?? undefined}
                  disabled={reason !== null}
                  checked={picked.has(option.id)}
                  onChange={() => toggle({ product, option })}
                />
              );
            },
          }}
          manageSlot={{
            label: "관리",
            width: 72,
            per: "option",
            cell: (product, option) => {
              const reason = optionBlockReason(option, addedOptionIds);
              return addedOptionIds.has(option.id) ? (
                <AdminButton size="xs" variant="outline" disabled title={reason ?? undefined}>
                  추가됨
                </AdminButton>
              ) : (
                <AdminButton
                  size="xs"
                  disabled={reason !== null}
                  title={reason ?? undefined}
                  onClick={() => add([{ product, option }])}
                >
                  추가
                </AdminButton>
              );
            },
          }}
          isPicked={(_, option) => picked.has(option.id)}
        />
        <div className="mt-5">
          <Pagination
            page={filters.page}
            totalPages={data.totalPages}
            size="sm"
            onPageChange={(page) => apply({ page })}
          />
        </div>
      </>
    );
  };

  return (
    <>
      <ProductSearchBox
        filters={filters}
        tree={tree}
        onRetryCategories={categoryError ? retryCategories : undefined}
        bigId={bigId}
        midId={midId}
        mids={mids}
        onSearch={(keyword) => apply({ keyword: keyword.trim() })}
        onSelectBig={(id) => apply({ categoryId: id || null })}
        onSelectMid={(id) => apply({ categoryId: id || bigId })}
        onSelectSalesType={(salesType) => apply({ salesType })}
        onReset={() => apply(EMPTY_FILTERS)}
      />
      {renderList()}
      <p className="mt-2 text-xs text-admin-muted">
        이미 품목에 있는 상품 코드와 판매 가능 0 인 재고품·중고품은 고를 수 없습니다. 같은 물건을 더
        넣으려면 품목 표에서 수량을 바꿔 주세요.
      </p>
    </>
  );
}
