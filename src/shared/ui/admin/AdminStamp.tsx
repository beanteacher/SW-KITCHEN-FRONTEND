import type { ReactNode } from "react";

interface Props {
  // 글자·테두리 색
  color: string;
  children: ReactNode;
}

// 관리 화면 상태 표시: 상태 색 굵은 테두리의 각진 도장
export default function AdminStamp({ color, children }: Props) {
  return (
    <span
      style={{ color, borderColor: color }}
      className="inline-flex h-5 items-center border-[1.5px] px-1.5 text-xs leading-[17px] font-bold whitespace-nowrap"
    >
      {children}
    </span>
  );
}
