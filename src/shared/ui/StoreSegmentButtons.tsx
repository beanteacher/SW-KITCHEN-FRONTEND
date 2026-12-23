"use client";

import { cn } from "@/shared/lib";

interface Props<T extends string> {
  label: string;
  // 고르지 않았으면 빈 문자열
  value: T | "";
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  small?: boolean;
  invalid?: boolean;
}

// 짧은 값: 붙은 선택 버튼 (높이 40px). 오류면 테두리 빨강
export default function StoreSegmentButtons<T extends string>({
  label,
  value,
  onChange,
  options,
  small,
  invalid,
}: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex">
      {options.map((option, index) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-10 border border-l-0 border-[#d0d0d0] bg-white px-3.5 text-sm text-[#555]",
              small ? "min-w-16" : "min-w-[88px]",
              index === 0 && "rounded-l-[4px] border-l",
              index === options.length - 1 && "rounded-r-[4px]",
              invalid && "border-store-danger",
              on && "border-black bg-black font-semibold text-white",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
