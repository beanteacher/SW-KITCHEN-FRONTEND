import { Suspense } from "react";
import { EstimateRequestPage } from "@/widgets/estimate-request";
import { FreshPage } from "@/shared/ui";

export default function EstimateNewPage() {
  return (
    // 로그인하지 않았으면 돌아올 주소를 읽으므로 기다린다
    <Suspense>
      <FreshPage>
        <EstimateRequestPage />
      </FreshPage>
    </Suspense>
  );
}
