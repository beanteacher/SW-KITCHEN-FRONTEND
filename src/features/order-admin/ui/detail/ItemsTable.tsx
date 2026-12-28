import type { ReactNode } from "react";
import { ItemTypeBadge } from "@/entities/product";
import { formatNumber } from "@/shared/lib";
import { AdminTable, AdminTd, AdminTh } from "@/shared/ui/admin";

export interface ItemRow {
  key: number;
  itemType: "NEW" | "STOCK" | "USED" | "CUSTOM";
  itemName: string;
  productCode: string | null;
  spec: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  // 수량 아래 파란 작은 글씨 (반품된 수량)
  note?: ReactNode;
}

const NUM = "text-right tabular-nums whitespace-nowrap";

// 품목 표: No. · 구분 · 품명 · 상품 코드 · 규격 · 수량 · 단가 · 금액 + 합계 줄 (주문 상세·견적서 패널)
export default function ItemsTable({ rows, total }: { rows: ItemRow[]; total: number }) {
  return (
    <AdminTable>
      <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
        <colgroup>
          <col className="w-14" />
          <col className="w-[90px]" />
          <col />
          <col className="w-[140px]" />
          <col className="w-[140px]" />
          <col className="w-20" />
          <col className="w-[130px]" />
          <col className="w-[140px]" />
        </colgroup>
        <thead>
          <tr>
            <AdminTh>No.</AdminTh>
            <AdminTh>구분</AdminTh>
            <AdminTh>품명</AdminTh>
            <AdminTh>상품 코드</AdminTh>
            <AdminTh>규격</AdminTh>
            <AdminTh>수량</AdminTh>
            <AdminTh>단가</AdminTh>
            <AdminTh>금액</AdminTh>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.key}>
              <AdminTd className="h-11">{index + 1}</AdminTd>
              <AdminTd>
                <ItemTypeBadge itemType={row.itemType} />
              </AdminTd>
              <AdminTd className="text-left wrap-anywhere">{row.itemName}</AdminTd>
              <AdminTd>{row.productCode ?? <span className="text-admin-muted">-</span>}</AdminTd>
              <AdminTd className="wrap-anywhere">{row.spec}</AdminTd>
              <AdminTd>
                {row.quantity}
                {row.note && <small className="block text-[11px] text-[#1a56c4]">{row.note}</small>}
              </AdminTd>
              <AdminTd className={NUM}>{formatNumber(row.unitPrice)}원</AdminTd>
              <AdminTd className={NUM}>{formatNumber(row.amount)}원</AdminTd>
            </tr>
          ))}
          <tr className="bg-[#fafafa] [&>*]:border-b-0">
            <AdminTd colSpan={7} className="h-11 text-right font-bold">
              합계
            </AdminTd>
            <AdminTd className={`${NUM} text-[14px] font-bold`}>{formatNumber(total)}원</AdminTd>
          </tr>
        </tbody>
      </table>
    </AdminTable>
  );
}
