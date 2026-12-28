"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function FilterPanel({ children }: { children: ReactNode }) {
  const panel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 64rem)");
    const close = () => {
      if (wide.matches) panel.current?.close();
    };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);
  return (
    <>
      <aside className="hidden lg:sticky lg:top-4 lg:block lg:max-h-[calc(100vh-32px)] lg:self-start lg:overflow-y-auto">
        {children}
      </aside>
      <button
        type="button"
        aria-haspopup="dialog"
        className="min-h-10 justify-self-start rounded border border-line px-4 text-sm lg:hidden"
        onClick={() => panel.current?.showModal()}
      >
        필터
      </button>
      <dialog
        ref={panel}
        aria-label="필터"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(300px,85vw)] overscroll-contain bg-white backdrop:bg-black/35"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div
          className="min-h-full p-5"
          onClickCapture={(event) => {
            if (event.target instanceof Element && event.target.closest("a"))
              panel.current?.close();
          }}
        >
          <button
            className="mb-2 min-h-10 text-sm underline"
            type="button"
            onClick={() => panel.current?.close()}
          >
            닫기
          </button>
          {children}
        </div>
      </dialog>
    </>
  );
}
