import { Suspense } from "react";
import { EstimateRequestDone } from "@/widgets/estimate-request";

export default function EstimateDonePage() {
  return (
    // 견적 번호를 주소창에서 읽으므로 기다린다
    <Suspense>
      <EstimateRequestDone />
    </Suspense>
  );
}
