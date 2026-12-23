import type { ReactNode } from "react";

interface Props {
  id: string;
  title: string;
  // 제목 오른쪽 버튼
  action?: ReactNode;
  rows: { label: string; value: ReactNode }[];
}

// 구역 하나: 제목 + 검정 선 + 항목 이름과 내용. 주소 끝 #id 로 열면 제목에 초점이 간다
export default function InfoSection({ id, title, action, rows }: Props) {
  return (
    <section aria-labelledby={id} className="mt-10 first-of-type:mt-6 sm:mt-12">
      <div className="flex min-h-10 items-center justify-between gap-4 border-b-2 border-b-black pb-3">
        <h2 id={id} tabIndex={-1} className="scroll-mt-4 text-lg leading-[1.4] font-bold">
          {title}
        </h2>
        {action}
      </div>
      <dl>
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-1 border-b border-[#ebebeb] px-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4"
          >
            <dt className="text-[15px] leading-[1.6] font-semibold">{row.label}</dt>
            <dd className="text-sm leading-[1.7] text-[#333] tabular-nums [&_b]:font-bold [&_b]:text-black [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-4">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
