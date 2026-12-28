import { Suspense } from "react";
import { ClaimManager } from "@/features/order-claim-admin";
import { FreshPage } from "@/shared/ui";

export default function AdminOrderClaimPage() {
  // 탭·페이지를 주소창에서 읽으므로 기다린다
  // 다른 화면에 다녀오면 상세 창을 닫는다
  return (
    <Suspense>
      <FreshPage>
        <ClaimManager />
      </FreshPage>
    </Suspense>
  );
}
