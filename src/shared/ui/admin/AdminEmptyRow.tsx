import type { ReactNode } from "react";

// 표 안 가운데 상태 글 (불러오는 중·없음·오류)
export default function AdminEmptyRow({
  colSpan,
  children,
}: {
  colSpan: number;
  children: ReactNode;
}) {
  return (
    <tr>
      <td colSpan={colSpan} role="status" className="py-20 text-center text-admin-sub">
        {children}
      </td>
    </tr>
  );
}
