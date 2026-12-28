"use client";

import { type ReactNode, useId } from "react";
import { formatStoreDate } from "@/shared/lib";

interface Props {
  title: string;
  // 공지만 게시일이 있다
  date?: string;
  open: boolean;
  onToggle: () => void;
  // 펼쳤을 때만 그린다
  children: ReactNode;
}

// 제목을 누르면 바로 아래에 본문을 펼친다. 본문은 제목 글자보다 24px 더 들여쓴다
export default function ArticleRow({ title, date, open, onToggle, children }: Props) {
  const bodyId = useId();
  return (
    <div className="border-b border-[#ddd]">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggle}
          className="flex w-full items-center gap-3 py-[18px] text-left font-semibold"
        >
          <span
            aria-hidden
            className={`mx-0.5 size-[7px] shrink-0 border-r-[1.5px] border-b-[1.5px] border-[#555] motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out ${open ? "rotate-45" : "-rotate-45"}`}
          />
          <span className="min-w-0 break-keep wrap-anywhere">{title}</span>
          {date && (
            <time
              dateTime={date}
              className="ml-auto shrink-0 text-[13px] font-normal text-[#666] tabular-nums"
            >
              {formatStoreDate(date)}
            </time>
          )}
        </button>
      </h2>
      <div
        id={bodyId}
        hidden={!open}
        className="mb-[22px] ml-[47px] leading-[1.75] break-keep whitespace-pre-wrap text-[#444] wrap-anywhere"
      >
        {open && children}
      </div>
    </div>
  );
}
