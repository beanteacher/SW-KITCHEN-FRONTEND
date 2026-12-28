import type { ReactNode } from "react";

interface Props {
  title: string;
  // 제목 바로 옆 작은 회색 글자
  note?: ReactNode;
  // 제목 줄 오른쪽 버튼 자리
  action?: ReactNode;
  children: ReactNode;
}

// 관리 화면의 한 구역: 제목 줄 + 내용 (견적서 작성·주문 상세 등)
export default function AdminSection({ title, note, action, children }: Props) {
  return (
    <section aria-label={title} className="mt-[22px]">
      <h2 className="mb-2 flex items-center gap-2 text-[15px] font-bold">
        {title}
        {note && <small className="text-xs font-normal text-admin-muted">{note}</small>}
        {action && <span className="ml-auto flex gap-1.5">{action}</span>}
      </h2>
      {children}
    </section>
  );
}
