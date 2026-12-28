"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import {
  type EstimateDto,
  EstimateStatusBadge,
  STATUS_LABEL,
  formatRegion,
  useAdminAllEstimates,
} from "@/entities/estimate";
import { useStaffList } from "@/entities/member";
import { formatDateTime, formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import {
  AdminRetryError,
  AdminButton,
  adminButtonClass,
  AdminCheckbox,
  AdminDatePicker,
  AdminEmptyRow,
  AdminPageHeader,
  AdminSelect,
  AdminTable,
  AdminTd,
  AdminTh,
} from "@/shared/ui/admin";
import { ALL_STATUSES, type AllListFilters, toAllSearchParams } from "../lib/allListFilters";
import { useAllListSearchParams } from "../model/useAllListSearchParams";
import ChangeStaffDialog from "./ChangeStaffDialog";
import RequestSearchBox, { TD, TH } from "./RequestSearchBox";

const ORDER_OPTIONS: { value: EstimateDto.AdminOrderBy; label: string }[] = [
  { value: "CREATED_DESC", label: "최근 요청순" },
  { value: "CREATED_ASC", label: "오래된 요청순" },
  { value: "OPEN_DATE_ASC", label: "오픈 예정일순" },
];

const COLUMN_COUNT = 11;
const DASH = <span className="text-admin-muted">-</span>;
// 담당자를 바꿀 수 있는 상태 (그 밖은 서버가 막는다)
const STAFF_CHANGEABLE: EstimateDto.Status[] = ["ASSIGNED", "QUOTED"];

type ExtraFilters = Pick<AllListFilters, "statuses" | "staffId" | "from" | "to">;

// 상태·담당자·요청 기간 조건 줄. [검색]을 누를 때 검색어·지역과 함께 보낸다
function ExtraRows({
  value,
  onChange,
}: {
  value: ExtraFilters;
  onChange: (next: ExtraFilters) => void;
}) {
  const { data: staffList = [], isError: staffError, refetch: retryStaff } = useStaffList();
  const toggle = (status: EstimateDto.Status) => {
    const has = value.statuses.includes(status);
    // 하나는 남긴다 (모두 끄면 볼 것이 없다)
    if (has && value.statuses.length === 1) return;
    const next = has
      ? value.statuses.filter((item) => item !== status)
      : [...value.statuses, status];
    onChange({ ...value, statuses: ALL_STATUSES.filter((item) => next.includes(item)) });
  };

  return (
    <>
      <tr>
        <th scope="row" className={TH}>
          상태
        </th>
        <td className={TD}>
          <div className="flex gap-4">
            {ALL_STATUSES.map((status) => (
              <AdminCheckbox
                key={status}
                label={STATUS_LABEL[status]}
                checked={value.statuses.includes(status)}
                onChange={() => toggle(status)}
              />
            ))}
          </div>
        </td>
      </tr>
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

// 전체 견적 (관리자만): 모든 상태·담당자의 견적. 맡은 견적은 [수정]·[조회]로 견적서 작성 화면을 열고, [담당자 변경]으로 넘긴다
export default function EstimateAllManager() {
  const { filters, hrefWith, search, sort, reset } = useAllListSearchParams();
  const { data, isPending, isError, refetch } = useAdminAllEstimates(toAllSearchParams(filters));
  const [extra, setExtra] = useState<ExtraFilters>({
    statuses: filters.statuses,
    staffId: filters.staffId,
    from: filters.from,
    to: filters.to,
  });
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
        <AdminButton variant="change" size="xs" onClick={() => setStaffRow(row)}>
          담당자 변경
        </AdminButton>
      </span>
    );
  };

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
      return <AdminEmptyRow colSpan={COLUMN_COUNT}>찾는 견적이 없습니다.</AdminEmptyRow>;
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
        <AdminTd>{row.staffName ?? DASH}</AdminTd>
        <AdminTd className="text-right whitespace-nowrap tabular-nums">
          {row.totalAmount === null ? DASH : `${formatNumber(row.totalAmount)}원`}
        </AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {formatDateTime(row.createdAt)}
        </AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {row.quotedAt ? formatDateTime(row.quotedAt) : DASH}
        </AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {row.revisedAt ? formatDateTime(row.revisedAt) : DASH}
        </AdminTd>
        <AdminTd className="whitespace-nowrap">{renderManage(row)}</AdminTd>
      </tr>
    ));
  };

  return (
    <>
      <AdminPageHeader title="전체 견적" />

      <RequestSearchBox
        // 주소가 바뀌면(초기화·뒤로 가기) 칸을 주소 값으로 다시 채운다
        key={`${filters.keyword}|${filters.sido}|${filters.sigungu}`}
        keyword={filters.keyword}
        sido={filters.sido}
        sigungu={filters.sigungu}
        onSearch={(base) => search({ ...base, ...extra })}
        onReset={() => {
          setExtra({ statuses: ALL_STATUSES, staffId: null, from: "", to: "" });
          reset();
        }}
        extraRows={<ExtraRows value={extra} onChange={setExtra} />}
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
            <col className="w-12" />
            <col className="w-[88px]" />
            <col />
            <col className="w-[104px]" />
            <col className="w-24" />
            <col className="w-16" />
            <col className="w-[104px]" />
            <col className="w-[146px]" />
            <col className="w-[146px]" />
            <col className="w-[146px]" />
            <col className="w-[150px]" />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>No.</AdminTh>
              <AdminTh>고객</AdminTh>
              <AdminTh>가게</AdminTh>
              <AdminTh>지역</AdminTh>
              <AdminTh>상태</AdminTh>
              <AdminTh>담당자</AdminTh>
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

      <ChangeStaffDialog row={staffRow} onClose={() => setStaffRow(null)} />
    </>
  );
}
