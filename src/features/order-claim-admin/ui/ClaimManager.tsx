"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, useState } from "react";
import {
  CLAIM_REASON_LABEL,
  CLAIM_STATUS_LABEL,
  CLAIM_TYPE_LABEL,
  type OrderDto,
  useAdminClaims,
  useClaimRequestedCount,
} from "@/entities/order";
import { formatDate, formatDateTime, formatNumber, useLastPageRedirect } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import {
  AdminButton,
  AdminEmptyRow,
  AdminErrorNotice,
  AdminPageHeader,
  AdminTabLink,
  AdminTable,
  AdminTd,
  AdminTh,
} from "@/shared/ui/admin";
import Link from "next/link";
import {
  CLAIM_TABS,
  claimItemsLabel,
  parseClaimListParams,
  toClaimListQuery,
} from "../lib/claimList";
import ClaimDetailModal from "./ClaimDetailModal";

// 반품·교환 관리: [신청 N] [승인] [거절] 탭. [상세조회]로 넓은 모달을 열어 승인·거절한다
export default function ClaimManager() {
  const pathname = usePathname();
  const { tab, page } = parseClaimListParams(useSearchParams());
  const { data, isPlaceholderData, isPending, isError, refetch } = useAdminClaims(tab, page);
  const { data: requestedCount } = useClaimRequestedCount();
  const [openId, setOpenId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const requested = tab === "REQUESTED";
  const columnCount = 9;

  const hrefOf = (next: { tab: OrderDto.ClaimStatus; page: number }) => {
    const query = toClaimListQuery(next);
    return query ? `${pathname}?${query}` : pathname;
  };

  const waitingForPage = useLastPageRedirect(page, data, isPlaceholderData, (page) =>
    hrefOf({ tab, page }),
  );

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
    if (isPending || waitingForPage)
      return <AdminEmptyRow colSpan={columnCount}>불러오는 중…</AdminEmptyRow>;
    if (data.totalElements === 0) {
      return (
        <AdminEmptyRow colSpan={columnCount}>
          {requested ? "처리할 신청이 없습니다." : "신청이 없습니다."}
        </AdminEmptyRow>
      );
    }

    const first = (data.page - 1) * data.size + 1;
    return data.content.map((row, index) => (
      <tr key={row.id}>
        <AdminTd className="h-11">{formatNumber(first + index)}</AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {formatDateTime(row.createdAt)}
        </AdminTd>
        <AdminTd className="tabular-nums">
          <Link href={`/admin/order/${row.orderId}`} className="text-[#1a56c4] underline">
            {row.orderNo}
          </Link>
        </AdminTd>
        <AdminTd className="wrap-anywhere">{row.ordererName}</AdminTd>
        <AdminTd className="text-left wrap-anywhere">{claimItemsLabel(row.items)}</AdminTd>
        <AdminTd>{CLAIM_TYPE_LABEL[row.claimType]}</AdminTd>
        <AdminTd>{CLAIM_REASON_LABEL[row.reasonType]}</AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {requested ? (
            row.refundDueOn ? (
              formatDate(row.refundDueOn)
            ) : (
              <span className="text-admin-muted">-</span>
            )
          ) : row.processedAt ? (
            formatDateTime(row.processedAt)
          ) : (
            <span className="text-admin-muted">-</span>
          )}
        </AdminTd>
        <AdminTd>
          <AdminButton variant="outline" size="xs" onClick={() => setOpenId(row.id)}>
            상세조회
          </AdminButton>
        </AdminTd>
      </tr>
    ));
  };

  return (
    <>
      <AdminPageHeader title="반품·교환 관리" />

      <nav aria-label="반품·교환 관리 탭" className="mb-3.5 flex border-b border-admin-border">
        {CLAIM_TABS.map((status) => (
          <AdminTabLink
            key={status}
            href={hrefOf({ tab: status, page: 1 })}
            active={tab === status}
            count={status === "REQUESTED" ? requestedCount : undefined}
          >
            {CLAIM_STATUS_LABEL[status]}
          </AdminTabLink>
        ))}
      </nav>

      {notice && <AdminErrorNotice className="mb-3">{notice}</AdminErrorNotice>}

      <AdminTable>
        <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
          <colgroup>
            <col className="w-14" />
            <col className="w-40" />
            <col className="w-[140px]" />
            <col className="w-[90px]" />
            <col />
            <col className="w-[70px]" />
            <col className="w-[100px]" />
            <col className={requested ? "w-[110px]" : "w-40"} />
            <col className="w-[90px]" />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>No.</AdminTh>
              <AdminTh>신청 일시</AdminTh>
              <AdminTh>주문 번호</AdminTh>
              <AdminTh>고객</AdminTh>
              <AdminTh>상품</AdminTh>
              <AdminTh>종류</AdminTh>
              <AdminTh>사유</AdminTh>
              <AdminTh>{requested ? "환불 기한" : "처리 일시"}</AdminTh>
              <AdminTh>관리</AdminTh>
            </tr>
          </thead>
          <tbody>{renderRows()}</tbody>
        </table>
      </AdminTable>
      {data && (
        <div className="mt-5">
          <Pagination
            page={page}
            totalPages={data.totalPages}
            size="sm"
            getHref={(next) => hrefOf({ tab, page: next })}
          />
        </div>
      )}

      {openId !== null && (
        <ClaimDetailModal
          claimId={openId}
          onClose={() => {
            setOpenId(null);
            setNotice(null);
          }}
          onAlreadyProcessed={(message) => {
            setOpenId(null);
            setNotice(message);
          }}
        />
      )}
    </>
  );
}
