import type { ReactNode } from "react";
import { cn } from "@/shared/lib";

// 견적 요청 폼 칸 모양: 높이 40, 테두리 #d0d0d0, 둥글기 4. 오류는 빨간 테두리
export function inputClass(invalid?: boolean, width = "w-full") {
  return cn(
    "h-10 rounded-[4px] border border-[#d0d0d0] px-2.5 text-sm outline-none placeholder:text-[#8a8a8a] focus:border-black read-only:bg-white",
    width,
    invalid && "border-store-danger focus:border-store-danger",
  );
}

// 묶음: 제목 + 위 2px 검정 선 아래 줄들
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-11 first-of-type:mt-0">
      <h2 className="mb-3 text-lg leading-[normal] font-bold">{title}</h2>
      <div className="border-t-2 border-t-black">{children}</div>
    </section>
  );
}

// 한 줄: 왼쪽 이름 150px, 필수는 빨간 *
export function FormRow({
  label,
  required,
  name,
  children,
}: {
  label: string;
  required?: boolean;
  name?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-field={name}
      className="flex flex-col gap-1.5 border-b border-[#ebebeb] px-1 py-3.5 sm:flex-row sm:gap-0"
    >
      <span className="shrink-0 pt-0 text-sm font-medium text-[#333] sm:w-[150px] sm:pt-[9px]">
        {label}
        {required && <span className="text-store-danger"> *</span>}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function FormHint({ children }: { children: ReactNode }) {
  return <p className="mx-0.5 mt-1.5 text-xs leading-[normal] text-[#8a8a8a]">{children}</p>;
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="mx-0.5 mt-1.5 text-xs leading-[normal] text-store-danger">
      {children}
    </p>
  );
}
