import { Suspense } from "react";
import { EstimateWritePage } from "@/features/estimate-admin-write";
import { FreshPage } from "@/shared/ui";

export default function AdminEstimateWriteRoute() {
  // 다른 화면에 다녀오면 고치던 내용을 버리고 새로 받아 채운다
  return (
    <Suspense>
      <FreshPage>
        <EstimateWritePage />
      </FreshPage>
    </Suspense>
  );
}
