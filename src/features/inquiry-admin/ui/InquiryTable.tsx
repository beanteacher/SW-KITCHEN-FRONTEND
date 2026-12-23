"use client";

import type { ReactNode } from "react";
import { INQUIRY_KIND_LABEL, type InquiryDto } from "@/entities/inquiry";
import { formatDateTime } from "@/shared/lib";
import { AdminButton, AdminEmptyRow, AdminTable, AdminTd, AdminTh } from "@/shared/ui/admin";

const COLUMN_COUNT = 6;

interface Row {
  id: number;
  kind: InquiryDto.Kind;
  title: string;
  customerName: string;
  registeredAt: string;
  last: ReactNode;
}

interface Props {
  // 비어 있으면 불러오는 중
  rows?: Row[];
  isError: boolean;
  onRetry: () => void;
  emptyMessage: string;
  lastHeading: string;
  onOpen: (id: number) => void;
}

// 문의와 분쟁 기록이 같이 쓰는 표. 마지막 칸만 다르다
export default function InquiryTable({
  rows,
  isError,
  onRetry,
  emptyMessage,
  lastHeading,
  onOpen,
}: Props) {
  const renderRows = () => {
    if (isError) {
      return (
        <AdminEmptyRow colSpan={COLUMN_COUNT}>
          목록을 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={onRetry}>
            다시 시도
          </AdminButton>
        </AdminEmptyRow>
      );
    }
    if (!rows) return <AdminEmptyRow colSpan={COLUMN_COUNT}>불러오는 중…</AdminEmptyRow>;
    if (rows.length === 0)
      return <AdminEmptyRow colSpan={COLUMN_COUNT}>{emptyMessage}</AdminEmptyRow>;

    return rows.map((row) => (
      <tr key={row.id}>
        <AdminTd className="h-11 tabular-nums">{row.id}</AdminTd>
        <AdminTd>{INQUIRY_KIND_LABEL[row.kind]}</AdminTd>
        <AdminTd className="text-left">
          <button
            type="button"
            onClick={() => onOpen(row.id)}
            className="text-left text-[#1a56c4] wrap-anywhere hover:underline"
          >
            {row.title}
          </button>
        </AdminTd>
        <AdminTd className="wrap-anywhere">{row.customerName}</AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {formatDateTime(row.registeredAt)}
        </AdminTd>
        <AdminTd className="tabular-nums">{row.last}</AdminTd>
      </tr>
    ));
  };

  return (
    <AdminTable>
      <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
        <colgroup>
          <col className="w-[75px]" />
          <col className="w-[110px]" />
          <col />
          <col className="w-[120px]" />
          <col className="w-40" />
          <col className="w-[120px]" />
        </colgroup>
        <thead>
          <tr>
            <AdminTh>번호</AdminTh>
            <AdminTh>종류</AdminTh>
            <AdminTh>제목</AdminTh>
            <AdminTh>고객명</AdminTh>
            <AdminTh>등록 일시</AdminTh>
            <AdminTh>{lastHeading}</AdminTh>
          </tr>
        </thead>
        <tbody>{renderRows()}</tbody>
      </table>
    </AdminTable>
  );
}
