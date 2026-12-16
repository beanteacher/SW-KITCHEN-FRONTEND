import { Suspense } from "react";
import { OrderManager } from "@/features/order-admin";

export default function AdminOrderPage() {
  // 탭·검색 조건·페이지를 주소창에서 읽으므로 기다린다
  return (
    <Suspense>
      <OrderManager />
    </Suspense>
  );
}
