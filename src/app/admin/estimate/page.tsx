import { Suspense } from "react";
import { EstimateQuotedManager } from "@/features/estimate-admin-list";

export default function AdminEstimateQuotedPage() {
  // 탭·검색 조건·페이지를 주소창에서 읽으므로 기다린다
  return (
    <Suspense>
      <EstimateQuotedManager />
    </Suspense>
  );
}
