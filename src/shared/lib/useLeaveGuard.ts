"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { createLeaveHistory } from "./leaveHistory";

// 링크와 뒤로 가기는 화면에서 묻고 새로 고침·창 닫기는 브라우저가 묻는다.
export function useLeaveGuard(dirty: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<string | (() => void) | null>(null);
  const guard = useRef<ReturnType<typeof createLeaveHistory> | null>(null);
  const leaving = useRef(false);

  useLayoutEffect(() => {
    if (!dirty) return;
    leaving.current = false;
    guard.current ??= createLeaveHistory(window, () => setPending("back"));
    const stop = guard.current.start();
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!leaving.current) event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (
        leaving.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey
      )
        return;
      const anchor = (event.target as Element).closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank") return;
      const url = new URL(anchor.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      event.preventDefault();
      event.stopPropagation();
      setPending(url.pathname + url.search + url.hash);
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      stop();
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const finish = async () => {
    leaving.current = true;
    setPending(null);
    await guard.current?.clear();
  };
  const navigate = async (href: string) => {
    await finish();
    router.push(href);
  };
  return {
    pendingHref:
      dirty && pending !== null ? (typeof pending === "string" ? pending : "action") : null,
    stay: () => setPending(null),
    ask: (target: string | (() => void)) => {
      if (dirty) setPending(() => target);
      else if (typeof target === "string") void navigate(target);
      else target();
    },
    finish,
    navigate,
    leave: async () => {
      leaving.current = true;
      setPending(null);
      if (pending === "back") await guard.current?.back();
      else if (typeof pending === "string") await navigate(pending);
      else if (pending) {
        await finish();
        pending();
      }
    },
  };
}
