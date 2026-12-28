import { Suspense } from "react";
import { OrderManager } from "@/features/order-admin";
import { FreshPage } from "@/shared/ui";

export default function AdminOrderPage() {
  // 탭·검색 조건·페이지를 주소창에서 읽으므로 기다린다
  // 다른 화면에 다녀오면 환불 대상 선택을 풀고 확인 창을 닫는다
  return (
    <Suspense>
      <FreshPage>
        <OrderManager />
      </FreshPage>
    </Suspense>
  );
}
