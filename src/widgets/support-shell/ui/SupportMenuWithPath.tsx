"use client";

import { usePathname } from "next/navigation";
import SupportMenu from "./SupportMenu";

// 지금 주소로 고른 메뉴를 표시한다. 주소를 읽으므로 Suspense 안에 둔다
export default function SupportMenuWithPath() {
  const pathname = usePathname();
  return <SupportMenu pathname={pathname} />;
}
