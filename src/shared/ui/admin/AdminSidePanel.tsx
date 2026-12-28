"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef } from "react";
import { cn, useOutsidePress } from "@/shared/lib";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  // 무엇이 막고 있는지, 무엇을 하면 풀리는지 한 줄
  description?: ReactNode;
  // 1320px 은 표가 든 패널, 640px(narrow)은 글 하나를 읽고 쓰는 패널
  narrow?: boolean;
  children?: ReactNode;
}

// 관리자 옆 패널: 막힌 작업을 화면을 옮기지 않고 오른쪽에서 처리한다
// 알림 창(Dialog)처럼 브라우저 기본 <dialog> 에 포커스 가두기·Esc 닫기·닫은 뒤 원래 버튼으로 포커스 돌려주기를 맡긴다
export default function AdminSidePanel({
  open,
  onClose,
  title,
  description,
  narrow = false,
  children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const outsidePress = useOutsidePress(onClose);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Next 는 떠난 화면을 지우지 않고 숨겨 둔다. 열린 창은 숨겨져도 화면 전체를 막으므로 숨길 때 닫는다
  // 창이 화면에서 빠지기 전에 닫아야 브라우저가 누른 버튼으로 초점을 돌려준다 (useEffect 는 빠진 뒤에 돈다)
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      {...outsidePress}
      className={cn(
        "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none max-w-[100vw] overflow-x-auto bg-admin-bg p-0 text-[13px] text-ink shadow-[-6px_0_24px_rgba(0,0,0,.18)] backdrop:bg-black/40",
        narrow ? "w-[640px]" : "w-[1320px]",
      )}
    >
      {open && (
        // 패널 안은 줄이지 않는다. 화면이 패널보다 좁으면 패널 안이 가로로 스크롤된다
        <div className={cn("flex h-full flex-col", narrow ? "min-w-[640px]" : "min-w-[1320px]")}>
          <header className="flex items-start justify-between gap-4 border-b border-admin-line bg-white px-6 pt-[18px] pb-3.5">
            <div className="min-w-0">
              <h2 id={titleId} className="text-[17px] font-bold wrap-anywhere">
                {title}
              </h2>
              {description && <p className="mt-1 leading-[18px] text-admin-sub">{description}</p>}
            </div>
            <button
              type="button"
              aria-label="닫기"
              onClick={onClose}
              className="grid size-8 shrink-0 place-items-center rounded-[2px] border border-admin-border bg-white text-[#444]"
            >
              <X className="size-4" aria-hidden />
            </button>
          </header>
          <div className="flex-1 overflow-auto px-6 pt-4 pb-8">{children}</div>
        </div>
      )}
    </dialog>
  );
}
