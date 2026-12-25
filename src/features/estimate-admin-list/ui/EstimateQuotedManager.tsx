"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { type EstimateDto, formatRegion, useAdminEstimates } from "@/entities/estimate";
import { formatDateTime, formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import {
  AdminButton,
  adminButtonClass,
  AdminEmptyRow,
  AdminPageHeader,
  AdminSelect,
  AdminTable,
  AdminTabLink,
  AdminTd,
  AdminTh,
} from "@/shared/ui/admin";
import { type ListTab, QUOTED_TABS, toAdminSearchParams } from "../lib/requestListFilters";
import { useRequestListSearchParams } from "../model/useRequestListSearchParams";
import RequestSearchBox from "./RequestSearchBox";

const TAB_LABEL: Partial<Record<ListTab, string>> = {
  quoted: "견적 완료",
  ordered: "주문 완료",
  canceled: "취소",
};

const EMPTY_MESSAGE: Partial<Record<ListTab, string>> = {
  quoted: "견적 완료한 견적이 없습니다.",
  ordered: "주문 완료된 견적이 없습니다.",
  canceled: "취소된 견적이 없습니다.",
};

const ORDER_OPTIONS: { value: EstimateDto.AdminOrderBy; label: string }[] = [
  { value: "QUOTED_DESC", label: "최근 견적순" },
  { value: "QUOTED_ASC", label: "오래된 견적순" },
];

const COLUMN_COUNT = 9;
const DASH = <span className="text-admin-muted">-</span>;

// 견적서 화면: 견적 완료 뒤의 견적. 견적 완료는 [수정], 주문 완료·취소는 [조회]로 견적서 작성 화면을 연다
// 담당자에게는 서버가 자기가 맡은 견적만 준다
export default function EstimateQuotedManager() {
  const { filters, hrefWith, tabHref, search, sort, reset } =
    useRequestListSearchParams(QUOTED_TABS);
  const { data, isPending, isError, refetch } = useAdminEstimates(toAdminSearchParams(filters));
  const editable = filters.tab === "quoted";
  const searching = !!(filters.keyword || filters.sido);

  const renderRows = (): ReactNode => {
    if (isError) {
      return (
        <AdminEmptyRow colSpan={COLUMN_COUNT}>
          목록을 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={() => refetch()}>
            다시 시도
          </AdminButton>
        </AdminEmptyRow>
      );
    }
    if (isPending) return <AdminEmptyRow colSpan={COLUMN_COUNT}>불러오는 중…</AdminEmptyRow>;
    if (data.content.length === 0) {
      return (
        <AdminEmptyRow colSpan={COLUMN_COUNT}>
          {searching ? "찾는 견적이 없습니다." : EMPTY_MESSAGE[filters.tab]}
        </AdminEmptyRow>
      );
    }

    // 번호는 지금 페이지 기준 순번
    const first = (data.page - 1) * data.size + 1;
    return data.content.map((row, index) => {
      const href = `/admin/estimate/${row.id}`;
      return (
        <tr key={row.id}>
          <AdminTd className="h-11">{formatNumber(first + index)}</AdminTd>
          <AdminTd className="wrap-anywhere">{row.customerName}</AdminTd>
          <AdminTd className="text-left wrap-anywhere">
            <Link href={href} className="text-[#1a56c4] underline">
              {row.storeName ?? `${row.customerName} 님`}
            </Link>
          </AdminTd>
          <AdminTd>{formatRegion(row.regionSido, row.regionSigungu)}</AdminTd>
          <AdminTd className="text-right whitespace-nowrap tabular-nums">
            {row.totalAmount === null ? DASH : `${formatNumber(row.totalAmount)}원`}
          </AdminTd>
          <AdminTd>{row.staffName ?? DASH}</AdminTd>
          <AdminTd className="whitespace-nowrap tabular-nums">
            {row.quotedAt ? formatDateTime(row.quotedAt) : DASH}
          </AdminTd>
          <AdminTd className="whitespace-nowrap tabular-nums">
            {row.revisedAt ? formatDateTime(row.revisedAt) : DASH}
          </AdminTd>
          <AdminTd>
            <Link
              href={href}
              className={adminButtonClass({ variant: editable ? "edit" : "outline", size: "xs" })}
            >
              {editable ? "수정" : "조회"}
            </Link>
          </AdminTd>
        </tr>
      );
    });
  };

  return (
    <>
      <AdminPageHeader title="견적서" />

      <nav aria-label="견적서 탭" className="mb-3.5 flex border-b border-admin-border">
        {QUOTED_TABS.map((tab) => (
          <AdminTabLink key={tab} href={tabHref(tab)} active={filters.tab === tab}>
            {TAB_LABEL[tab]}
          </AdminTabLink>
        ))}
      </nav>

      <RequestSearchBox
        // 주소가 바뀌면(초기화·뒤로 가기·탭) 칸을 주소 값으로 다시 채운다
        key={`${filters.keyword}|${filters.sido}|${filters.sigungu}`}
        keyword={filters.keyword}
        sido={filters.sido}
        sigungu={filters.sigungu}
        onSearch={search}
        onReset={reset}
      />

      <div className="mb-2 flex items-end justify-between gap-2">
        <p className="min-h-[1lh]">
          {data && !isError && (
            <>
              검색 결과 <b className="text-admin-error">{formatNumber(data.totalElements)}</b>건
            </>
          )}
        </p>
        <AdminSelect
          aria-label="정렬"
          className="w-[150px]"
          options={ORDER_OPTIONS}
          value={filters.orderBy}
          onChange={sort}
        />
      </div>
      <AdminTable>
        <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
          <colgroup>
            <col className="w-14" />
            <col className="w-[90px]" />
            <col />
            <col className="w-[130px]" />
            <col className="w-[120px]" />
            <col className="w-20" />
            <col className="w-[150px]" />
            <col className="w-[150px]" />
            <col className="w-20" />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>No.</AdminTh>
              <AdminTh>고객</AdminTh>
              <AdminTh>가게</AdminTh>
              <AdminTh>지역</AdminTh>
              <AdminTh>합계</AdminTh>
              <AdminTh>담당자</AdminTh>
              <AdminTh>견적일</AdminTh>
              <AdminTh title="[다시 견적 완료]로 견적서를 고친 마지막 시각">견적 수정일</AdminTh>
              <AdminTh>관리</AdminTh>
            </tr>
          </thead>
          <tbody>{renderRows()}</tbody>
        </table>
      </AdminTable>
      {data && (
        <div className="mt-5">
          <Pagination
            page={filters.page}
            totalPages={data.totalPages}
            size="sm"
            getHref={(page) => hrefWith({ page })}
          />
        </div>
      )}
    </>
  );
}
