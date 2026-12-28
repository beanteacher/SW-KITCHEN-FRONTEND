import { Suspense } from "react";
import { OrderDetailPage } from "@/features/order-admin";
import { FreshPage } from "@/shared/ui";

export default function AdminOrderDetailRoute() {
  // 다른 화면에 다녀오면 열어 둔 창과 패널을 닫는다
  return (
    <Suspense>
      <FreshPage>
        <OrderDetailPage />
      </FreshPage>
    </Suspense>
  );
}
