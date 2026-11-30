import { Suspense } from "react";
import { EstimateWriteAdmin } from "@/widgets/estimate-admin";
import { FreshPage } from "@/shared/ui";

export default function AdminEstimateWriteRoute() {
  // 다른 화면에 다녀오면 고치던 내용을 버리고 새로 받아 채운다
  return (
    <Suspense>
      <FreshPage>
        <EstimateWriteAdmin />
      </FreshPage>
    </Suspense>
  );
}
