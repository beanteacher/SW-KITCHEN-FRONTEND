"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef } from "react";
import { cn } from "@/shared/lib";
import AdminButton from "./AdminButton";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  // 묶음 여러 개를 나란히 보일 때 (요청서 보기 등)
  wide?: boolean;
  children?: ReactNode;
  // 바닥 오른쪽, [닫기] 뒤에 오는 할 일 버튼
  actions?: ReactNode;
}

// 관리자 모달: 화면을 옮기지 않고 가운데 창에서 내용을 읽거나 한 가지 일을 한다
// 알림 창(Dialog)처럼 브라우저 기본 <dialog> 에 포커스 가두기·Esc 닫기·닫은 뒤 원래 버튼으로 포커스 돌려주기를 맡긴다
// 열면 첫 버튼인 [×] 에 초점이 간다
export default function AdminModal({
  open,
  onClose,
  title,
  description,
  wide,
  children,
  actions,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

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
      // 바깥(어두운 곳)을 누르면 닫힌다. 창 안을 누르면 target 이 안쪽 요소라 닫히지 않는다
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "m-auto max-h-[calc(100dvh-64px)] max-w-[calc(100vw-48px)] overflow-x-auto rounded-[2px] bg-white p-0 text-[13px] text-ink shadow-[0_6px_24px_rgba(0,0,0,.2)] backdrop:bg-black/40",
        wide ? "w-[1100px]" : "w-[800px]",
      )}
    >
      {open && (
        // 창 안은 줄이지 않는다. 화면이 창보다 좁으면 창 안이 가로로 스크롤된다
        <div
          className={cn(
            "flex max-h-[calc(100dvh-64px)] flex-col",
            wide ? "min-w-[1100px]" : "min-w-[800px]",
          )}
        >
          <header className="flex items-start justify-between gap-4 border-b border-admin-line px-6 pt-[18px] pb-3.5">
            <div>
              <h2 id={titleId} className="text-[17px] font-bold">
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
          <div className="flex-1 overflow-auto px-6 pt-4 pb-5">{children}</div>
          <footer className="flex justify-end gap-1.5 border-t border-admin-line bg-[#fafafa] px-6 py-3">
            <AdminButton variant="outline" onClick={onClose}>
              닫기
            </AdminButton>
            {actions}
          </footer>
        </div>
      )}
    </dialog>
  );
}
