"use client";

import { CalendarDays } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib";
import Calendar from "./Calendar";

interface Props {
  value: string;
  onChange: (value: string) => void;
  label: string;
  min?: string;
  max?: string;
  invalid?: boolean;
  id?: string;
}

// 쇼핑몰 날짜 고르기 (높이 40px, 둥글기 4px). 브라우저 기본 날짜 칸은 기기마다 모양이 달라 쓰지 않는다
export default function DatePicker({ value, onChange, label, min, max, invalid, id }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // 바깥을 누르면 닫힌다
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const finish = (picked?: string) => {
    if (picked !== undefined) onChange(picked);
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="relative inline-block w-40 align-middle">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-[4px] border border-[#d0d0d0] bg-white px-2.5 text-left text-sm text-black outline-none focus-visible:border-black",
          open && "border-black",
          invalid && "border-store-danger",
        )}
      >
        {value ? <span>{value}</span> : <span className="text-[#8a8a8a]">YYYY-MM-DD</span>}
        <CalendarDays className="size-4 shrink-0 text-[#8a8a8a]" aria-hidden />
      </button>
      {open && (
        <Calendar
          value={value}
          min={min}
          max={max}
          label={label}
          rounded="rounded-[4px]"
          onPick={finish}
          onClose={() => finish()}
        />
      )}
    </div>
  );
}
