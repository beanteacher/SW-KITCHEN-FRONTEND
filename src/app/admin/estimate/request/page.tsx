import { Suspense } from "react";
import { EstimateRequestManager } from "@/features/estimate-admin-list";
import { FreshPage } from "@/shared/ui";

export default function AdminEstimateRequestPage() {
  // 검색 조건·페이지를 주소창에서 읽으므로 기다린다
  // 다른 화면에 다녀오면 요청서 창을 닫는다
  return (
    <Suspense>
      <FreshPage>
        <EstimateRequestManager />
      </FreshPage>
    </Suspense>
  );
}
