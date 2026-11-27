"use client";

import { EstimateRequestManager } from "@/features/estimate-admin-request";
import { useMe } from "@/features/auth";

// 견적 요청 화면. 관리자인지에 따라 담당자 칸과 설명 줄이 다르다 (보이는 견적은 서버가 거른다)
export default function EstimateRequestAdmin() {
  const { data: me } = useMe();

  if (!me) return null;
  return <EstimateRequestManager isAdmin={me.role === "ADMIN"} />;
}
