import { Suspense } from "react";
import { InquiryAdmin } from "@/widgets/inquiry-admin";
import { FreshPage } from "@/shared/ui";

export default function AdminInquiryPage() {
  // 탭·조건·페이지를 주소창에서 읽으므로 기다린다
  // 다른 화면에 다녀오면 답변 패널과 쓰던 답변을 지운다
  return (
    <Suspense>
      <FreshPage>
        <InquiryAdmin />
      </FreshPage>
    </Suspense>
  );
}
