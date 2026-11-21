import { Suspense } from "react";
import { EstimateInquiryList } from "@/features/estimate-inquiry";
import { FreshPage } from "@/shared/ui";

export default function EstimateInquiryPage() {
  return (
    // 페이지 번호를 주소창에서 읽으므로 기다린다
    <Suspense>
      <FreshPage>
        <EstimateInquiryList />
      </FreshPage>
    </Suspense>
  );
}
