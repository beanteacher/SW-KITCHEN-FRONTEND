"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import {
  type EstimateDto,
  EstimateStatusBadge,
  STATUS_LABEL,
  formatRegion,
  useAdminEstimates,
} from "@/entities/estimate";
import { useStaffList } from "@/entities/member";
import { formatDateTime, formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import {
  AdminRetryError,
  AdminButton,
  adminButtonClass,
  AdminRadio,
  AdminDatePicker,
  AdminEmptyRow,
  AdminPageHeader,
  AdminSelect,
  AdminTable,
  AdminTd,
  AdminTh,
} from "@/shared/ui/admin";
import {
  ESTIMATE_STATUSES,
  type EstimateListFilters,
  toEstimateSearchParams,
} from "../lib/estimateListFilters";
import { useEstimateListSearchParams } from "../model/useEstimateListSearchParams";
import ChangeStaffDialog from "./ChangeStaffDialog";
import RequestSearchBox, { TD, TH } from "./RequestSearchBox";

const ORDER_OPTIONS: { value: EstimateDto.AdminOrderBy; label: string }[] = [
  { value: "CREATED_DESC", label: "최근 요청순" },
  { value: "CREATED_ASC", label: "오래된 요청순" },
  { value: "OPEN_DATE_ASC", label: "오픈 예정일순" },
  { value: "QUOTED_DESC", label: "최근 견적순" },
  { value: "QUOTED_ASC", label: "오래된 견적순" },
];
const DASH = <span className="text-admin-muted">-</span>;
// 담당자를 바꿀 수 있는 상태 (그 밖은 서버가 막는다)
const STAFF_CHANGEABLE: EstimateDto.Status[] = ["ASSIGNED", "QUOTED"];

type ExtraFilters = Pick<EstimateListFilters, "staffId" | "from" | "to">;

interface RowProps {
  value: ExtraFilters;
  onChange: (next: ExtraFilters) => void;
}

function StaffRow({ value, onChange }: RowProps) {
  const { data: staffList = [], isError: staffError, refetch: retryStaff } = useStaffList();
  return (
    <tr>
      <th scope="row" className={TH}>
        담당자
      </th>
      <td className={TD}>
        <AdminSelect
          aria-label="담당자"
          className="w-40"
          options={[
            { value: 0, label: "담당자 전체" },
            ...staffList.map((staff) => ({ value: staff.id, label: staff.name ?? "" })),
          ]}
          value={value.staffId ?? 0}
          onChange={(id) => onChange({ ...value, staffId: id || null })}
        />
        {staffError && (
          <AdminRetryError message="담당자를 불러오지 못했습니다." onRetry={retryStaff} />
        )}
      </td>
    </tr>
  );
}

function ExtraRows({
  value,
  onChange,
  isAdmin,
  status,
  onStatus,
}: RowProps & {
  isAdmin: boolean;
  status: EstimateListFilters["status"];
  onStatus: (status: EstimateListFilters["status"]) => void;
}) {
  return (
    <>
      <tr>
        <th scope="row" className={TH}>
          상태
        </th>
        <td className={TD}>
          {[null, ...ESTIMATE_STATUSES]
            .filter((item) => isAdmin || item !== "REQUESTED")
            .map((item) => (
              <AdminRadio
                key={item ?? ""}
                name="status"
                label={item ? STATUS_LABEL[item] : "전체"}
                checked={status === item}
                onChange={() => onStatus(item)}
              />
            ))}
        </td>
      </tr>
      {isAdmin && <StaffRow value={value} onChange={onChange} />}
      <tr>
        <th scope="row" className={TH}>
          요청 기간
        </th>
        <td className={TD}>
          <div className="flex items-center gap-1.5">
            <AdminDatePicker
              label="요청 기간 시작"
              value={value.from}
              max={value.to || undefined}
              onChange={(from) => onChange({ ...value, from })}
            />
            ~
            <AdminDatePicker
              label="요청 기간 끝"
              value={value.to}
              min={value.from || undefined}
              onChange={(to) => onChange({ ...value, to })}
            />
          </div>
        </td>
      </tr>
    </>
  );
}

function EstimateSearch({
  filters,
  search,
  reset,
  isAdmin,
}: Pick<ReturnType<typeof useEstimateListSearchParams>, "filters" | "search" | "reset"> & {
  isAdmin: boolean;
}) {
  const filterKey = JSON.stringify([
    isAdmin,
    filters.keyword,
    filters.sido,
    filters.sigungu,
    filters.status,
    filters.staffId,
    filters.from,
    filters.to,
  ]);
  const [previousKey, setPreviousKey] = useState(filterKey);
  const initial = { staffId: filters.staffId, from: filters.from, to: filters.to };
  const [extra, setExtra] = useState<ExtraFilters>(initial);
  // 상태 라디오의 초점을 유지하도록 검색 폼을 교체하지 않고 입력값만 맞춘다.
  if (previousKey !== filterKey) {
    setPreviousKey(filterKey);
    setExtra(initial);
  }
  return (
    <RequestSearchBox
      filterKey={filterKey}
      keyword={filters.keyword}
      sido={filters.sido}
      sigungu={filters.sigungu}
      onSearch={(base) => search({ ...base, ...extra, status: filters.status })}
      onReset={() => {
        setExtra({ staffId: null, from: "", to: "" });
        reset();
      }}
      extraRows={(base) => (
        <ExtraRows
          isAdmin={isAdmin}
          status={filters.status}
          onStatus={(status) => search({ ...base, ...extra, status })}
          value={extra}
          onChange={setExtra}
        />
      )}
    />
  );
}

export default function EstimateManager({ isAdmin }: { isAdmin: boolean }) {
  const columnCount = isAdmin ? 11 : 10;
  const { filters, hrefWith, search, sort, reset } = useEstimateListSearchParams(isAdmin);
  const { data, isPending, isError, refetch } = useAdminEstimates(toEstimateSearchParams(filters));
  const [staffRow, setStaffRow] = useState<EstimateDto.AdminSummary | null>(null);

  const renderManage = (row: EstimateDto.AdminSummary) => {
    const href = `/admin/estimate/${row.id}`;
    if (row.status === "REQUESTED") return <span className="text-admin-muted">배정 전</span>;
    if (!STAFF_CHANGEABLE.includes(row.status)) {
      return (
        <Link href={href} className={adminButtonClass({ variant: "outline", size: "xs" })}>
          조회
        </Link>
      );
    }
    return (
      <span className="inline-flex gap-1">
        <Link href={href} className={adminButtonClass({ variant: "edit", size: "xs" })}>
          수정
        </Link>
        {isAdmin && (
          <AdminButton variant="change" size="xs" onClick={() => setStaffRow(row)}>
            담당자 변경
          </AdminButton>
        )}
      </span>
    );
  };

  const renderRows = (): ReactNode => {
    if (isError) {
      return (
        <AdminEmptyRow colSpan={columnCount}>
          목록을 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={() => refetch()}>
            다시 시도
          </AdminButton>
        </AdminEmptyRow>
      );
    }
    if (isPending) return <AdminEmptyRow colSpan={columnCount}>불러오는 중…</AdminEmptyRow>;
    if (data.content.length === 0) {
      return <AdminEmptyRow colSpan={columnCount}>찾는 견적이 없습니다.</AdminEmptyRow>;
    }

    // 번호는 지금 정렬·페이지 기준 순번
    const first = (data.page - 1) * data.size + 1;
    return data.content.map((row, index) => (
      <tr key={row.id}>
        <AdminTd className="h-11">{formatNumber(first + index)}</AdminTd>
        <AdminTd className="truncate" title={row.customerName}>
          {row.customerName}
        </AdminTd>
        <AdminTd className="text-left wrap-anywhere">
          {/* 아무도 맡지 않은 견적은 열 곳이 없어 글자만 */}
          {!row.storeName ? (
            <span className="text-admin-muted">가게 이름 없음</span>
          ) : row.status === "REQUESTED" ? (
            row.storeName
          ) : (
            <Link href={`/admin/estimate/${row.id}`} className="text-[#1a56c4] underline">
              {row.storeName}
            </Link>
          )}
        </AdminTd>
        <AdminTd>{formatRegion(row.regionSido, row.regionSigungu)}</AdminTd>
        <AdminTd>
          <EstimateStatusBadge status={row.status} variant="admin" />
        </AdminTd>
        {isAdmin && <AdminTd>{row.staffName ?? DASH}</AdminTd>}
        <AdminTd className="text-right whitespace-pre tabular-nums">
          {row.totalAmount === null ? DASH : `${formatNumber(row.totalAmount)}원`}
        </AdminTd>
        <AdminTd className="whitespace-pre tabular-nums">
          {formatDateTime(row.createdAt).replace(" ", "\n")}
        </AdminTd>
        <AdminTd className="whitespace-pre tabular-nums">
          {row.quotedAt ? formatDateTime(row.quotedAt).replace(" ", "\n") : DASH}
        </AdminTd>
        <AdminTd className="whitespace-pre tabular-nums">
          {row.revisedAt ? formatDateTime(row.revisedAt).replace(" ", "\n") : DASH}
        </AdminTd>
        <AdminTd className="whitespace-nowrap">{renderManage(row)}</AdminTd>
      </tr>
    ));
  };

  return (
    <>
      <AdminPageHeader title="견적" />

      <EstimateSearch isAdmin={isAdmin} filters={filters} search={search} reset={reset} />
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
            <col className="w-12" />
            <col className="w-[88px]" />
            <col />
            <col className="w-[104px]" />
            <col className="w-24" />
            {isAdmin && <col className="w-16" />}
            <col className="w-[104px]" />
            <col className="w-[100px]" />
            <col className="w-[100px]" />
            <col className="w-[100px]" />
            <col className={isAdmin ? "w-[150px]" : "w-[72px]"} />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>No.</AdminTh>
              <AdminTh>고객</AdminTh>
              <AdminTh>가게</AdminTh>
              <AdminTh>지역</AdminTh>
              <AdminTh>상태</AdminTh>
              {isAdmin && <AdminTh>담당자</AdminTh>}
              <AdminTh>합계</AdminTh>
              <AdminTh>요청일</AdminTh>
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

      {isAdmin && <ChangeStaffDialog row={staffRow} onClose={() => setStaffRow(null)} />}
    </>
  );
}
