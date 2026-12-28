"use client";

import Link from "next/link";
import { formatRegion, useReservations } from "@/entities/estimate";
import { formatDate, formatNumber } from "@/shared/lib";
import {
  AdminButton,
  AdminSidePanel,
  AdminTable,
  AdminTd,
  AdminTh,
  adminButtonClass,
} from "@/shared/ui/admin";
import { reservationSummary } from "../lib/reservationSummary";

export interface ReservationTarget {
  optionId: number;
  productCode: string;
  productName: string;
}

interface Props {
  // 고른 옵션. 비어 있으면 닫혀 있다
  target: ReservationTarget | null;
  onClose: () => void;
}

// 재고를 잡아 둔 수량보다 줄이려다 막혔을 때, 그 옵션을 잡아 둔 견적을 옆 패널에서 보고 견적서를 고치러 간다
export default function ReservationPanel({ target, onClose }: Props) {
  const { data, isPending, isError, refetch } = useReservations(target?.optionId ?? null);

  const renderBody = () => {
    if (isError)
      return (
        <p role="status" className="py-16 text-center text-admin-sub">
          목록을 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={() => refetch()}>
            다시 시도
          </AdminButton>
        </p>
      );
    if (isPending)
      return (
        <p role="status" className="py-16 text-center text-admin-sub">
          불러오는 중…
        </p>
      );
    const rows = data.estimates;
    if (rows.length === 0) return null;
    return (
      <AdminTable>
        <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
          <colgroup>
            <col />
            <col className="w-[130px]" />
            <col className="w-[100px]" />
            <col className="w-[360px]" />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>견적</AdminTh>
              <AdminTh>담당자</AdminTh>
              <AdminTh>잡아 둔 수량</AdminTh>
              <AdminTh>할 일</AdminTh>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.estimateRequestId}>
                <AdminTd className="h-12 text-left">
                  {/* 남의 견적은 서버가 가게 이름·지역·요청일을 주지 않는다 */}
                  {row.editable ? (
                    <>
                      <b className="block font-semibold">{row.storeName ?? "가게 이름 없음"}</b>
                      <small className="text-xs text-admin-muted">
                        {row.regionSido && formatRegion(row.regionSido, row.regionSigungu)}
                        {row.createdAt && ` · ${formatDate(row.createdAt)} 요청`}
                      </small>
                    </>
                  ) : (
                    <span className="text-admin-muted">다른 담당자의 견적</span>
                  )}
                </AdminTd>
                <AdminTd>
                  {row.staffName}
                  {row.mine && <span className="text-admin-muted"> (나)</span>}
                </AdminTd>
                <AdminTd className="text-right tabular-nums">{formatNumber(row.quantity)}</AdminTd>
                <AdminTd className="text-left">
                  {row.editable ? (
                    <Link
                      href={`/admin/estimate/${row.estimateRequestId}`}
                      className={adminButtonClass({ variant: "edit", size: "xs" })}
                    >
                      견적 수정
                    </Link>
                  ) : (
                    <span className="text-admin-sub">
                      {row.staffName} 담당 견적입니다. 담당자에게 견적 수정을 요청해 주세요.
                    </span>
                  )}
                </AdminTd>
              </tr>
            ))}
          </tbody>
        </table>
      </AdminTable>
    );
  };

  return (
    <AdminSidePanel
      open={target !== null}
      onClose={onClose}
      title={target ? `${target.productName} ${target.productCode} 잡아 둔 견적` : ""}
      description={data && reservationSummary(data)}
    >
      {renderBody()}
    </AdminSidePanel>
  );
}
