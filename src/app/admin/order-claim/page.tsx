import { Suspense } from "react";
import { ClaimManager } from "@/features/order-claim-admin";

export default function AdminOrderClaimPage() {
  // 탭·페이지를 주소창에서 읽으므로 기다린다
  return (
    <Suspense>
      <ClaimManager />
    </Suspense>
  );
}
