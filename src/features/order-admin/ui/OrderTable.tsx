"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { estimateName } from "@/entities/estimate";
import { type OrderDto, PAYMENT_METHOD_LABEL, useAdminOrders } from "@/entities/order";
import { formatDateTime, formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import { AdminButton, AdminEmptyRow, AdminTable, AdminTd, AdminTh } from "@/shared/ui/admin";
import { orderItemsLabel } from "../lib/orderListFilters";

const COLUMN_COUNT = 8;

interface Props {
  params: OrderDto.AdminSearchParams;
  searching: boolean;
  pageHref: (page: number) => string;
}

// 주문 표. 관리 칸은 두지 않고 주문 번호 링크로 주문 상세에 들어간다
export default function OrderTable({ params, searching, pageHref }: Props) {
  const { data, isPending, isError, refetch } = useAdminOrders(params);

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
          {searching ? "찾는 주문이 없습니다." : "주문이 없습니다."}
        </AdminEmptyRow>
      );
    }

    // 번호는 지금 페이지 기준 순번
    const first = (data.page - 1) * data.size + 1;
    return data.content.map((row, index) => {
      const title = row.estimateName
        ? estimateName(row.estimateName.storeName, row.estimateName.customerName)
        : null;
      return (
        <tr key={row.id}>
          <AdminTd className="h-11">{formatNumber(first + index)}</AdminTd>
          <AdminTd className="tabular-nums">
            <Link href={`/admin/order/${row.id}`} className="text-[#1a56c4] underline">
              {row.orderNo}
            </Link>
          </AdminTd>
          <AdminTd className="whitespace-nowrap tabular-nums">
            {formatDateTime(row.createdAt)}
          </AdminTd>
          <AdminTd className="wrap-anywhere">{row.ordererName}</AdminTd>
          <AdminTd className="text-left wrap-anywhere">{orderItemsLabel(row, title)}</AdminTd>
          <AdminTd className="text-right whitespace-nowrap tabular-nums">
            {formatNumber(row.totalAmount)}원
          </AdminTd>
          <AdminTd>{PAYMENT_METHOD_LABEL[row.paymentMethod]}</AdminTd>
          <AdminTd>
            {row.orderType === "ESTIMATE" ? "견적" : "장바구니"}
            {row.estimateStaffName && (
              <span className="text-[11px] text-admin-muted"> · {row.estimateStaffName}</span>
            )}
          </AdminTd>
        </tr>
      );
    });
  };

  return (
    <>
      <p className="mb-2 min-h-[1lh]">
        {data && !isError && (
          <>
            검색 결과 <b className="text-admin-error">{formatNumber(data.totalElements)}</b>건
          </>
        )}
      </p>
      <AdminTable>
        <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
          <colgroup>
            <col className="w-14" />
            <col className="w-[140px]" />
            <col className="w-40" />
            <col className="w-[90px]" />
            <col />
            <col className="w-[120px]" />
            <col className="w-[90px]" />
            <col className="w-[130px]" />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>No.</AdminTh>
              <AdminTh>주문 번호</AdminTh>
              <AdminTh>주문 일시</AdminTh>
              <AdminTh>고객</AdminTh>
              <AdminTh>상품</AdminTh>
              <AdminTh>결제 금액</AdminTh>
              <AdminTh>결제 수단</AdminTh>
              <AdminTh>주문 경로</AdminTh>
            </tr>
          </thead>
          <tbody>{renderRows()}</tbody>
        </table>
      </AdminTable>
      {data && (
        <div className="mt-5">
          <Pagination
            page={params.page}
            totalPages={data.totalPages}
            size="sm"
            getHref={pageHref}
          />
        </div>
      )}
    </>
  );
}
