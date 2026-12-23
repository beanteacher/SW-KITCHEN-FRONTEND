import { Suspense } from "react";
import { InquiryAdmin } from "@/widgets/inquiry-admin";

export default function AdminInquiryPage() {
  // 탭·조건·페이지를 주소창에서 읽으므로 기다린다
  return (
    <Suspense>
      <InquiryAdmin />
    </Suspense>
  );
}
