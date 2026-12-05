"use client";

import { cn } from "@/shared/lib";

interface Option<T extends string> {
  value: T;
  label: string;
}

interface ChoiceProps<T extends string> {
  label: string;
  value: T | "";
  onChange: (value: T) => void;
}

// 업종 그림 — 굵기 1.5 의 단색 선 그림. 회색으로 두고 고른 것만 검정
const BUSINESS_ICON: Record<string, string> = {
  KOREAN: "M4 11h16a8 8 0 0 1-16 0Z M14 3.5 17 9M17.5 3 20 8.5",
  CHINESE:
    "M3.5 15c0-4.4 3.8-7.5 8.5-7.5s8.5 3.1 8.5 7.5Z M9 8.5 10 12M12 7.5V12M15 8.5 14 12 M3.5 15h17",
  JAPANESE:
    "M7 9h10a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-2a3 3 0 0 1 3-3Z M4 12.5h16M8 9v8M16 9v8",
  WESTERN: "M7 3v6a2 2 0 0 0 2 2v10M11 3v6a2 2 0 0 1-2 2M9 3v5 M16 21V3c2 1.5 3 4 3 7h-3",
  SNACK:
    "M4 20 18 6 M11 15a2 2 0 1 1-4 0a2 2 0 1 1 4 0 M14.5 11.5a2 2 0 1 1-4 0a2 2 0 1 1 4 0 M18 8a2 2 0 1 1-4 0a2 2 0 1 1 4 0",
  CAFE_BAKERY: "M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5Z M16 11h1.5a2 2 0 0 1 0 4H16M9 3v3M12 3v3",
  CHICKEN_PUB:
    "M6 7h10v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z M16 10h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M6 7a2.5 2.5 0 0 1 2.5-3 3 3 0 0 1 5 0A2.5 2.5 0 0 1 16 7",
  BBQ: "M19 13a7 7 0 1 1-14 0a7 7 0 1 1 14 0 M6 11h12M5.5 14h13M7 17h10M9 3c-1 1.2 1 2 0 3.2M13 3c-1 1.2 1 2 0 3.2",
  BUFFET: "M4 16a8 8 0 0 1 16 0Z M3 16h18M12 6V8M11 6h2",
  CATERING:
    "M5 6h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z M3 12h18M11 12v7M11 6v6",
};

// 업종: 그림 타일 5칸 × 2줄. 오류여도 테두리를 빨갛게 하지 않고 아래 빨간 글씨만 둔다
export function BusinessTiles<T extends string>({
  label,
  value,
  onChange,
  options,
}: ChoiceProps<T> & { options: Option<T>[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid max-w-[560px] grid-cols-5 gap-2">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-md border border-[#e0e0e0] bg-white px-1 text-[13px] text-[#555] hover:border-[#b5b5b5]",
              on &&
                "border-[1.5px] border-black bg-[#fafafa] font-semibold text-black hover:border-black",
            )}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className={cn("size-[26px]", on ? "text-black" : "text-[#6b6b6b]")}
            >
              <path d={BUSINESS_ICON[option.value]} />
            </svg>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// 가게 상태: 동그라미가 달린 설명 카드 2장
export function DescribedCards<T extends string>({
  label,
  value,
  onChange,
  options,
}: ChoiceProps<T> & { options: (Option<T> & { description: string })[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid max-w-[560px] grid-cols-2 gap-2.5">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "block rounded-md border border-[#e0e0e0] bg-white px-4 py-3.5 text-left",
              on && "border-[1.5px] border-black",
            )}
          >
            <b className="flex items-center gap-2 text-[15px] text-[#222]">
              <span
                aria-hidden
                className={cn(
                  "box-border size-4 shrink-0 rounded-full border-[1.5px] border-[#c4c4c4]",
                  on && "border-[5px] border-black",
                )}
              />
              {option.label}
            </b>
            <span className="mt-1 ml-6 block text-[13px] leading-normal text-[#8a8a8a]">
              {option.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// 짧은 값: 붙은 선택 버튼 (높이 40px). 오류면 테두리 빨강
export function SegmentButtons<T extends string>({
  label,
  value,
  onChange,
  options,
  small,
  invalid,
}: ChoiceProps<T> & { options: Option<T>[]; small?: boolean; invalid?: boolean }) {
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
