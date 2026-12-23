"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { CURRENT_POLICY, PolicyBody, type PolicyDocument } from "@/entities/policy";
import { formatStoreDate, useOutsidePress } from "@/shared/lib";

interface Props {
  policy: PolicyDocument;
  onClose: () => void;
}

// 약관·동의 본문 창. 가입 화면을 떠나지 않고 읽는다. 640px 보다 좁으면 화면 전체를 쓴다
export default function PolicyDialog({ policy, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const outsidePress = useOutsidePress(onClose);

  // 초점을 본문에 두어 방향키로 바로 읽는다. 닫으면 브라우저가 누른 [자세히]로 초점을 돌려준다
  // (창이 화면에서 빠지기 전에 닫아야 돌려주므로 useLayoutEffect 를 쓴다)
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    bodyRef.current?.focus();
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
      className="m-auto size-full max-h-none max-w-none bg-white p-0 text-black backdrop:bg-black/45 sm:h-[min(720px,calc(100dvh-64px))] sm:w-[600px] sm:rounded-md"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-[#ebebeb] py-4 pr-4 pl-6">
          <div>
            <h2 id={titleId} className="text-lg leading-normal font-bold">
              {policy.name}
            </h2>
            {policy === CURRENT_POLICY.terms && (
              <p className="mt-0.5 text-[13px] text-[#555] tabular-nums">
                시행일 {formatStoreDate(policy.version)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 shrink-0 rounded-[4px] border border-[#d0d0d0] px-3.5 text-sm hover:border-black"
          >
            닫기
          </button>
        </header>
        <div
          ref={bodyRef}
          tabIndex={0}
          role="region"
          aria-labelledby={titleId}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 outline-none"
        >
          <PolicyBody policy={policy} />
        </div>
      </div>
    </dialog>
  );
}
