import type { ReactNode } from "react";
import { cn } from "@/shared/lib";
import AdminTable from "./AdminTable";

export interface InfoCell {
  label: string;
  value: ReactNode;
}

// 한 줄에 이름 칸 둘(4칸)까지. 칸이 하나면 표 너비로 늘린다. highlight 는 연한 파랑 바탕으로 가장 눈에 띄게
export type InfoRow = InfoCell[] | { cells: InfoCell[]; highlight: true };

interface Props {
  // false·null 은 그 조건이 아닐 때 빼는 줄
  rows: (InfoRow | false | null | undefined)[];
}

const TH =
  "w-[120px] border-b border-admin-head-line px-3 py-2.5 text-left font-semibold text-admin-text";
const TD = "border-b border-admin-head-line px-3 py-2.5 text-left";

// 읽기만 하는 이름 칸 표 (주문 상세·반품 신청 상세 등)
export default function AdminInfoTable({ rows }: Props) {
  return (
    <AdminTable>
      <table className="w-full table-fixed border-collapse text-[13px] [&_tr:last-child>*]:border-b-0">
        <colgroup>
          <col className="w-[120px]" />
          <col />
          <col className="w-[120px]" />
          <col />
        </colgroup>
        <tbody>
          {rows.map((row, index) => {
            if (!row) return null;
            const { cells, highlight } = Array.isArray(row)
              ? { cells: row, highlight: false }
              : row;
            return (
              <tr key={index} className={cn(highlight && "bg-[#eef4ff]")}>
                {cells.map((cell) => (
                  <Cell
                    key={cell.label}
                    cell={cell}
                    wide={cells.length === 1}
                    highlight={highlight}
                  />
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </AdminTable>
  );
}

function Cell({ cell, wide, highlight }: { cell: InfoCell; wide: boolean; highlight: boolean }) {
  return (
    <>
      <th scope="row" className={cn(TH, highlight ? "bg-[#e3ecfb]" : "bg-admin-fill")}>
        {cell.label}
      </th>
      <td className={cn(TD, "wrap-anywhere")} colSpan={wide ? 3 : undefined}>
        {cell.value}
      </td>
    </>
  );
}
