"use client";

import { useEffect } from "react";

// 다른 화면에서 /guide#return 처럼 들어오면 그 구역 제목에 초점을 둔다 (화면 안 이동은 브라우저가 한다)
export default function FocusHashSection() {
  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.focus({ preventScroll: true });
  }, []);
  return null;
}
