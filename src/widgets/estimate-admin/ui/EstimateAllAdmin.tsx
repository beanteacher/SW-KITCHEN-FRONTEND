"use client";

import { notFound } from "next/navigation";
import { useMe } from "@/features/auth";
import { EstimateAllManager } from "@/features/estimate-admin-list";

// 전체 견적은 관리자만. 담당자에게는 메뉴에 없고, 주소로 들어와도 없는 화면(404)으로 보인다
export default function EstimateAllAdmin() {
  const { data: me } = useMe();

  if (!me) return null;
  if (me.role !== "ADMIN") notFound();
  return <EstimateAllManager />;
}
