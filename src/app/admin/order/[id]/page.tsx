import { Suspense } from "react";
import { OrderDetailPage } from "@/features/order-admin";

export default function AdminOrderDetailRoute() {
  return (
    <Suspense>
      <OrderDetailPage />
    </Suspense>
  );
}
