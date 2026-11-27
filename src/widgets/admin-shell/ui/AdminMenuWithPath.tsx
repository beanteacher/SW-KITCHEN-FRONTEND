"use client";

import { usePathname } from "next/navigation";
import { useRequestedCount } from "@/entities/estimate";
import { useMe } from "@/features/auth";
import AdminMenu from "./AdminMenu";

// 지금 주소로 고른 메뉴를 표시하고, 역할에 맞는 메뉴만 보여 준다. 주소를 읽으므로 Suspense 안에 둔다
// 견적 요청 수는 맡기 뒤에 다시 읽는다
export default function AdminMenuWithPath() {
  const pathname = usePathname();
  const { data: me } = useMe();
  const { data: requestedCount } = useRequestedCount();
  return <AdminMenu activePath={pathname} role={me?.role} requestedCount={requestedCount} />;
}
