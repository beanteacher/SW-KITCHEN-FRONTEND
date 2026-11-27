"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import {
  BUSINESS_TYPE_LABEL,
  type EstimateDto,
  STORE_STATE_LABEL,
  formatRegion,
  useAdminEstimates,
  useRequestedCount,
} from "@/entities/estimate";
import { cn, formatDate, formatDateTime, formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import {
  AdminButton,
  AdminErrorNotice,
  AdminPageHeader,
  AdminSelect,
  AdminTable,
  AdminTd,
  AdminTh,
  adminButtonClass,
} from "@/shared/ui/admin";
import { toAdminSearchParams, toRequestListQuery } from "../lib/requestListFilters";
import { useRequestListSearchParams } from "../model/useRequestListSearchParams";
import RequestSearchBox from "./RequestSearchBox";
import RequestSheetModal from "./RequestSheetModal";

const ORDER_OPTIONS: { value: EstimateDto.AdminOrderBy; label: string }[] = [
  { value: "CREATED_ASC", label: "오래된 요청순" },
  { value: "CREATED_DESC", label: "최근 요청순" },
  { value: "OPEN_DATE_ASC", label: "오픈 예정일순" },
];

interface Props {
  // 관리자는 모든 담당자의 견적을 보고, 담당자 칸이 더 있다
  isAdmin: boolean;
}

// 견적 요청 화면: [견적 요청] 탭에서 요청서를 읽고 맡고, [담당자 배정] 탭에서 맡은 견적의 견적서를 쓰러 간다
export default function EstimateRequestManager({ isAdmin }: Props) {
  const { filters, hrefWith, tabHref, search, sort, reset } = useRequestListSearchParams();
  const query = toRequestListQuery(filters);
  const { data, isPending, isError, refetch } = useAdminEstimates(toAdminSearchParams(filters));
  const { data: requestedCount } = useRequestedCount();
  const [openRow, setOpenRow] = useState<EstimateDto.AdminSummary | null>(null);
  // 표 위 빨간 안내. 조건·탭·페이지가 바뀌면(다시 하면) 사라진다
  const [notice, setNotice] = useState<{ query: string; message: string } | null>(null);

  const requested = filters.tab === "requested";
  const showStaff = !requested && isAdmin;
  const columnCount = showStaff ? 11 : 10;
  const searching = !!(filters.keyword || filters.sido);

  const description = requested
    ? "[상세조회]로 요청서를 확인하고 [담당 배정]을 누르면 내 견적이 됩니다."
    : isAdmin
      ? undefined
      : "내가 맡은 견적만 보입니다.";

  const handleStale = (message: string) => {
    setOpenRow(null);
    setNotice({ query, message });
  };

  const renderRows = () => {
    if (isError) {
      return (
        <EmptyRow colSpan={columnCount}>
          목록을 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={() => refetch()}>
            다시 시도
          </AdminButton>
        </EmptyRow>
      );
    }
    if (isPending) return <EmptyRow colSpan={columnCount}>불러오는 중…</EmptyRow>;
    if (data.content.length === 0) {
      const message = searching
        ? "찾는 견적이 없습니다."
        : requested
          ? "새 견적 요청이 없습니다."
          : "배정된 견적이 없습니다.";
      return <EmptyRow colSpan={columnCount}>{message}</EmptyRow>;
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
          ) : requested ? (
            <button
              type="button"
              onClick={() => setOpenRow(row)}
              className="cursor-pointer text-left text-[#1a56c4] underline"
            >
              {row.storeName}
            </button>
          ) : (
            row.storeName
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
        {showStaff && <AdminTd>{row.staffName}</AdminTd>}
        <AdminTd>
          {requested ? (
            <AdminButton variant="outline" size="xs" onClick={() => setOpenRow(row)}>
              상세조회
            </AdminButton>
          ) : (
            <Link
              href={`/admin/estimate/${row.id}`}
              className={adminButtonClass({ variant: "edit", size: "xs" })}
            >
              견적서 작성
            </Link>
          )}
        </AdminTd>
      </tr>
    ));
  };

  return (
    <>
      <AdminPageHeader title="견적 요청" description={description} />

      <nav aria-label="견적 요청 탭" className="mb-3.5 flex border-b border-admin-border">
        <TabLink href={tabHref("requested")} active={requested}>
          견적 요청
          {requestedCount !== undefined && (
            <b className="ml-1 text-admin-error">
              <span className="sr-only">대기 </span>
              {formatNumber(requestedCount)}
              <span className="sr-only">건</span>
            </b>
          )}
        </TabLink>
        <TabLink href={tabHref("assigned")} active={!requested}>
          담당자 배정
        </TabLink>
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

      {notice?.query === query && (
        <AdminErrorNotice className="mb-3.5">{notice.message}</AdminErrorNotice>
      )}

      <div className="mb-2 flex items-end justify-between gap-2">
        <p>
          검색 결과 <b className="text-admin-error">{formatNumber(data?.totalElements ?? 0)}</b>건
        </p>
        <AdminSelect
          aria-label="정렬"
          className="w-[150px]"
          options={ORDER_OPTIONS}
          value={filters.orderBy}
          onChange={sort}
        />
      </div>
      <AdminTable className="overflow-x-auto">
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
            {showStaff && <col className="w-20" />}
            <col className={requested ? "w-20" : "w-[108px]"} />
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
              {showStaff && <AdminTh>담당자</AdminTh>}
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

function TabLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "-mb-px border border-b-0 px-[18px] py-[9px] text-[13px] leading-[normal]",
        active
          ? "border-admin-border bg-white font-bold text-black"
          : "border-transparent text-admin-sub hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}

function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} role="status" className="py-20 text-center text-admin-sub">
        {children}
      </td>
    </tr>
  );
}
