import type { ReactNode } from "react";

interface Props {
  title: string;
  // 제목 옆 회색 글자 (답변한 직원·일시)
  note?: ReactNode;
  children: ReactNode;
}

// 옆 패널 안의 글 한 묶음. 고객과 직원이 쓴 글은 일반 글자로 보여 주고 줄바꿈만 살린다
export default function PanelSection({ title, note, children }: Props) {
  return (
    <section className="mt-3 border border-admin-line bg-white px-5 py-4">
      <h3 className="mb-2 flex flex-wrap items-baseline gap-x-2 text-sm font-bold">
        {title}
        {note && <small className="text-xs font-normal text-admin-sub">{note}</small>}
      </h3>
      <div className="leading-[1.75] whitespace-pre-wrap wrap-anywhere">{children}</div>
    </section>
  );
}
