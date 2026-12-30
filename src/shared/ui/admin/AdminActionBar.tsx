import type { ReactNode } from "react";
import { cn } from "@/shared/lib";

interface Props {
  left: ReactNode;
  right: ReactNode;
  className?: string;
}

export default function AdminActionBar({ left, right, className }: Props) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-[5] -mx-6 -mb-[60px] flex items-center justify-between border-t border-admin-line bg-white px-6 py-3 shadow-[0_-2px_8px_rgba(0,0,0,.05)]",
        "[&_:is(button,a)]:h-9 [&_:is(button,a)]:min-w-[100px]",
        className,
      )}
    >
      <div className="flex items-center gap-1.5">{left}</div>
      <div className="flex items-center gap-1.5">{right}</div>
    </div>
  );
}
