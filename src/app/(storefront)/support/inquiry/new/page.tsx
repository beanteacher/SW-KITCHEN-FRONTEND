import { Suspense } from "react";
import { InquiryWritePage } from "@/widgets/inquiry-write";
import { FreshPage } from "@/shared/ui";

export default function InquiryNewPage() {
  return (
    // 로그인하지 않았으면 돌아올 주소를 읽으므로 기다린다
    <Suspense>
      <FreshPage>
        <InquiryWritePage board="PERSONAL" />
      </FreshPage>
    </Suspense>
  );
}
