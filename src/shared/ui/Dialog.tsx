"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/shared/lib";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  titleClassName?: string;
  // store 는 쇼핑몰 화면(넓고 둥글게), admin 은 관리자 화면(좁고 각지게)
  variant?: "store" | "admin";
  // 쇼핑몰 창 중 입력칸이 여럿인 창(배송지 등록 등)은 480px
  wide?: boolean;
  children?: ReactNode;
  actions: ReactNode;
}

const VARIANT = {
  store: {
    dialog:
      "w-[min(420px,calc(100vw-32px))] rounded-md px-6 pt-[26px] pb-[22px] text-sm backdrop:bg-black/45",
    title: "mb-2.5 text-lg font-bold",
    body: "leading-[1.6] text-[#555]",
    actions: "mt-[22px]",
  },
  admin: {
    // 안의 드롭다운 목록이 창 밖으로 펼쳐질 수 있게 자르지 않는다
    dialog: "w-[380px] overflow-visible rounded-[2px] p-6 text-[13px] backdrop:bg-black/50",
    title: "mb-3 text-base font-bold",
    body: "mb-5 leading-relaxed text-gray-600",
    actions: "",
  },
};

// 브라우저 기본 <dialog> 를 써서 포커스 가두기, Esc 닫기, 닫은 뒤 원래 버튼으로 포커스 돌려주기를 맡긴다
export default function Dialog({
  open,
  onClose,
  title,
  titleClassName,
  variant = "admin",
  wide = false,
  children,
  actions,
}: Props) {
  const style = VARIANT[variant];
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Next 는 떠난 화면을 지우지 않고 숨겨 둔다. 열린 창은 숨겨져도 화면 전체를 막으므로 숨길 때 닫는다
  // 다시 보일 때는 위 효과가 다시 돌아 open 이면 다시 연다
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
      className={cn("m-auto text-ink", style.dialog, wide && "w-[min(480px,calc(100vw-32px))]")}
    >
      <h2 id={titleId} className={cn(style.title, titleClassName)}>
        {title}
      </h2>
      {children && <div className={style.body}>{children}</div>}
      <div className={cn("flex justify-end gap-2", style.actions)}>{actions}</div>
    </dialog>
  );
}
