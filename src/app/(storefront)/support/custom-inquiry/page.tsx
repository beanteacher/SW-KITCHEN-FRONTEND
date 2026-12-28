import { Suspense } from "react";
import { InquiryList } from "@/features/my-inquiry";
import { FreshPage } from "@/shared/ui";

export default function CustomInquiryListPage() {
  return (
    // 페이지 번호를 주소창에서 읽으므로 기다린다
    <Suspense>
      <FreshPage>
        <InquiryList board="CUSTOM" />
      </FreshPage>
    </Suspense>
  );
}
