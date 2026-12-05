"use client";

import { CalendarDays } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib";
import Calendar from "../Calendar";

interface Props {
  value: string;
  onChange: (value: string) => void;
  label: string;
  min?: string;
  max?: string;
  invalid?: boolean;
  id?: string;
  "aria-describedby"?: string;
}

// 달력 높이 + 화면 아래 고정 줄(버튼 줄)이 들어갈 자리. 칸 아래가 이보다 좁으면 위로 연다
const ROOM_BELOW = 400;

// 관리자 날짜 고르기 (높이 32px, 둥글기 2px — 관리자 입력칸과 같은 크기). 달력은 쇼핑몰 칸과 같이 쓴다
export default function AdminDatePicker({
  value,
  onChange,
  label,
  min,
  max,
  invalid,
  id,
  "aria-describedby": describedBy,
}: Props) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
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
        aria-describedby={describedBy}
        onClick={() => {
          const bottom = buttonRef.current?.getBoundingClientRect().bottom ?? 0;
          setUp(window.innerHeight - bottom < ROOM_BELOW);
          setOpen(!open);
        }}
        className={cn(
          "flex h-8 w-full items-center justify-between gap-2 rounded-[2px] border border-admin-border bg-white px-2.5 text-left text-[13px] text-ink outline-none focus-visible:border-admin-text",
          open && "border-ink",
          invalid && "border-admin-error",
        )}
      >
        {value ? <span>{value}</span> : <span className="text-gray-400">YYYY-MM-DD</span>}
        <CalendarDays className="size-4 shrink-0 text-admin-muted" aria-hidden />
      </button>
      {open && (
        <Calendar
          value={value}
          min={min}
          max={max}
          label={label}
          rounded="rounded-[2px]"
          up={up}
          onPick={finish}
          onClose={() => finish()}
        />
      )}
    </div>
  );
}
