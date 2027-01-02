"use client";

import { useState } from "react";
import {
  BUSINESS_TYPE_LABEL,
  type EstimateDto,
  STORE_STATE_LABEL,
  formatRegion,
  useAdminEstimates,
} from "@/entities/estimate";
import { formatDate, formatDateTime, formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import {
  AdminButton,
  AdminEmptyRow,
  AdminErrorNotice,
  AdminPageHeader,
  AdminSelect,
  AdminTable,
  AdminTd,
  AdminTh,
} from "@/shared/ui/admin";
import { toAdminSearchParams, toListQuery } from "../lib/requestListFilters";
import { useRequestListSearchParams } from "../model/useRequestListSearchParams";
import RequestSearchBox from "./RequestSearchBox";
import RequestSheetModal from "./RequestSheetModal";

const ORDER_OPTIONS: { value: EstimateDto.AdminOrderBy; label: string }[] = [
  { value: "CREATED_ASC", label: "오래된 요청순" },
  { value: "CREATED_DESC", label: "최근 요청순" },
  { value: "OPEN_DATE_ASC", label: "오픈 예정일순" },
];

export default function EstimateRequestManager() {
  const { filters, hrefWith, search, sort, reset } = useRequestListSearchParams();
  const query = toListQuery(filters);
  const { data, isPending, isError, refetch } = useAdminEstimates(toAdminSearchParams(filters));
  const [openRow, setOpenRow] = useState<EstimateDto.AdminSummary | null>(null);
  // 표 위 빨간 안내. 조건·페이지가 바뀌면(다시 하면) 사라진다
  const [notice, setNotice] = useState<{ query: string; message: string } | null>(null);

  const searching = !!(filters.keyword || filters.sido);

  const handleStale = (message: string) => {
    setOpenRow(null);
    setNotice({ query, message });
  };

  const renderRows = () => {
    if (isError) {
      return (
        <AdminEmptyRow colSpan={10}>
          목록을 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={() => refetch()}>
            다시 시도
          </AdminButton>
        </AdminEmptyRow>
      );
    }
    if (isPending) return <AdminEmptyRow colSpan={10}>불러오는 중…</AdminEmptyRow>;
    if (data.content.length === 0) {
      const message = searching ? "찾는 견적이 없습니다." : "새 견적 요청이 없습니다.";
      return <AdminEmptyRow colSpan={10}>{message}</AdminEmptyRow>;
    }

    // 번호는 지금 정렬·페이지 기준 순번
    const first = (data.page - 1) * data.size + 1;
    return data.content.map((row, index) => (
      <tr key={row.id}>
        <AdminTd className="h-11">{formatNumber(first + index)}</AdminTd>
        <AdminTd className="wrap-anywhere">{row.customerName}</AdminTd>
        <AdminTd className="text-left wrap-anywhere">
          {!row.storeName ? (
            <span className="text-admin-muted">가게 이름 없음</span>
          ) : (
            <button
              type="button"
              onClick={() => setOpenRow(row)}
              className="cursor-pointer text-left text-[#1a56c4] underline"
            >
              {row.storeName}
            </button>
          )}
        </AdminTd>
        <AdminTd>{BUSINESS_TYPE_LABEL[row.businessType]}</AdminTd>
        <AdminTd>{formatRegion(row.regionSido, row.regionSigungu)}</AdminTd>
        <AdminTd>{STORE_STATE_LABEL[row.storeState]}</AdminTd>
        <AdminTd>
          {row.storeArea} · {row.kitchenArea}평
        </AdminTd>
        <AdminTd>
          {row.openDate ? formatDate(row.openDate) : <span className="text-admin-muted">-</span>}
        </AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {formatDateTime(row.createdAt)}
        </AdminTd>
        <AdminTd>
          <AdminButton variant="outline" size="xs" onClick={() => setOpenRow(row)}>
            상세조회
          </AdminButton>
        </AdminTd>
      </tr>
    ));
  };

  return (
    <>
      <AdminPageHeader
        title="견적 요청"
        description="[상세조회]로 요청서를 확인하고 [담당 배정]을 누르면 내 견적이 됩니다."
      />

      <RequestSearchBox
        // 주소가 바뀌면(초기화·뒤로 가기) 칸을 주소 값으로 다시 채운다
        key={`${filters.keyword}|${filters.sido}|${filters.sigungu}`}
        keyword={filters.keyword}
        sido={filters.sido}
        sigungu={filters.sigungu}
        onSearch={search}
        onReset={reset}
      />

      {notice?.query === query && (
        <AdminErrorNotice className="mb-3.5">{notice.message}</AdminErrorNotice>
      )}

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
        <table className="w-full min-w-[960px] table-fixed border-collapse text-[13px] leading-[18px]">
          <colgroup>
            <col className="w-14" />
            <col className="w-[90px]" />
            <col />
            <col className="w-[110px]" />
            <col className="w-[120px]" />
            <col className="w-20" />
            <col className="w-24" />
            <col className="w-24" />
            <col className="w-[150px]" />
            <col className="w-20" />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>No.</AdminTh>
              <AdminTh>고객</AdminTh>
              <AdminTh>가게</AdminTh>
              <AdminTh>업종</AdminTh>
              <AdminTh>지역</AdminTh>
              <AdminTh>가게 상태</AdminTh>
              <AdminTh>매장·주방</AdminTh>
              <AdminTh>오픈 예정</AdminTh>
              <AdminTh>요청일</AdminTh>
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

      <RequestSheetModal row={openRow} onClose={() => setOpenRow(null)} onStale={handleStale} />
    </>
  );
}
