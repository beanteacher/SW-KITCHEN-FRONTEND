import { Suspense } from "react";
import { EstimateRequestAdmin } from "@/widgets/estimate-admin";

export default function AdminEstimateRequestPage() {
  // 탭·검색 조건·페이지를 주소창에서 읽으므로 기다린다
  return (
    <Suspense>
      <EstimateRequestAdmin />
    </Suspense>
  );
}
