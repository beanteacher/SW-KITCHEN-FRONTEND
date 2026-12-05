"use client";

import { useEffect, useRef, useState } from "react";
import { addDays, cn, monthCells, todayIso } from "@/shared/lib";

interface Props {
  value: string;
  // "YYYY-MM-DD". 그 앞·뒤 날은 흐리게 하고 누를 수 없다
  min?: string;
  max?: string;
  label: string;
  onPick: (value: string) => void;
  onClose: () => void;
  rounded: string;
  // 칸 아래 공간이 모자라면 칸 위로 연다
  up?: boolean;
}

// 날짜 고르기의 달력. 쇼핑몰(DatePicker)·관리자(AdminDatePicker) 칸이 같이 쓴다
// ←→ 하루, ↑↓ 한 주, Enter 고르기, Esc 닫기
export default function Calendar({
  value,
  min,
  max,
  label,
  onPick,
  onClose,
  rounded,
  up = false,
}: Props) {
  const today = todayIso();
  const [view, setView] = useState((value || today).slice(0, 7));
  const [focused, setFocused] = useState(value || today);
  const gridRef = useRef<HTMLTableElement>(null);
  const [year, month] = view.split("-").map(Number);
  const { blanks, dates } = monthCells(year, month);
  const blocked = (iso: string) => Boolean((min && iso < min) || (max && iso > max));

  useEffect(() => {
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focused}"]`)?.focus();
  }, [focused, view]);

  const moveMonth = (step: number) => {
    const moved = new Date(year, month - 1 + step, 1);
    setView(`${moved.getFullYear()}-${String(moved.getMonth() + 1).padStart(2, "0")}`);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = addDays(focused, step);
    setView(next.slice(0, 7));
    setFocused(next);
  };

  const weeks: (string | null)[][] = [];
  const cells = [...Array<null>(blanks).fill(null), ...dates];
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));

  return (
    <div
      role="dialog"
      aria-label={`${label} 달력`}
      onKeyDown={onKeyDown}
      className={cn(
        "absolute left-0 z-40 w-[280px] border border-ink bg-white p-3 text-[13px] text-[#222] shadow-[0_6px_18px_rgba(0,0,0,.12)]",
        up ? "bottom-[calc(100%+4px)]" : "top-[calc(100%+4px)]",
        rounded,
      )}
    >
      <div className="mb-2 flex items-center justify-between text-sm font-bold">
        <MonthButton label="이전 달" onClick={() => moveMonth(-1)}>
          ‹
        </MonthButton>
        <span>
          {year}년 {month}월
        </span>
        <MonthButton label="다음 달" onClick={() => moveMonth(1)}>
          ›
        </MonthButton>
      </div>
      <table ref={gridRef} className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            {"일월화수목금토".split("").map((day, index) => (
              <th
                key={day}
                className={cn(
                  "h-7 text-xs font-medium text-[#8a8a8a]",
                  index === 0 && "text-[#e5484d]",
                  index === 6 && "text-[#2357c6]",
                )}
              >
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.find(Boolean)}>
              {Array.from({ length: 7 }, (_, index) => {
                const iso = week[index];
                if (!iso) return <td key={index} />;
                const disabled = blocked(iso);
                return (
                  <td key={iso} className="p-px text-center">
                    <button
                      type="button"
                      data-day={iso}
                      disabled={disabled}
                      aria-pressed={iso === value}
                      tabIndex={iso === focused ? 0 : -1}
                      onClick={() => onPick(iso)}
                      className={cn(
                        "h-8 w-[34px] rounded-[2px] outline-none hover:bg-[#f1f2f4] focus-visible:bg-[#f1f2f4]",
                        index === 0 && "text-[#e5484d]",
                        index === 6 && "text-[#2357c6]",
                        iso === today && "shadow-[inset_0_0_0_1px_#c4c9cf]",
                        iso === value && "bg-ink font-bold text-white! hover:bg-ink",
                        disabled && "cursor-default text-[#ccc]! hover:bg-transparent",
                      )}
                    >
                      {Number(iso.slice(8))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex justify-between border-t border-[#f0f0f0] pt-2">
        <FootButton onClick={() => onPick("")}>지우기</FootButton>
        <FootButton disabled={blocked(today)} onClick={() => onPick(today)}>
          오늘
        </FootButton>
      </div>
    </div>
  );
}

function MonthButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="size-7 rounded-[2px] border border-[#e0e0e0] bg-white text-sm leading-none text-[#333]"
    >
      {children}
    </button>
  );
}

function FootButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-7 rounded-[2px] border border-[#e0e0e0] bg-white px-2.5 text-xs text-[#333] disabled:cursor-default disabled:opacity-40"
    >
      {children}
    </button>
  );
}
