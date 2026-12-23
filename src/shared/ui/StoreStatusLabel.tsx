import type { ReactNode } from "react";

interface Props {
  // 글자·테두리 색
  color: string;
  children: ReactNode;
}

// 고객 화면 상태 칸: 상태 색 테두리 글자
export default function StoreStatusLabel({ color, children }: Props) {
  return (
    <span
      style={{ color, borderColor: color }}
      className="inline-flex h-6 items-center rounded-[4px] border px-2 text-xs font-semibold whitespace-nowrap"
    >
      {children}
    </span>
  );
}
