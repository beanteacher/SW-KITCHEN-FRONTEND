"use client";

import { notFound, useParams } from "next/navigation";
import { useAdminOrder } from "@/entities/order";
import { ApiError } from "@/shared/api";
import { ErrorView, StatusView } from "@/shared/ui";
import OrderDetailView from "./OrderDetailView";

// 주문 상세: 주소의 주문을 받아 온다. 없는 주문은 관리 404 화면
export default function OrderDetailPage() {
  const id = Number(useParams<{ id: string }>().id);
  const validId = Number.isInteger(id) && id > 0;
  const { data, error, isPending, refetch } = useAdminOrder(validId ? id : null);

  if (!validId || (error instanceof ApiError && error.status === 404)) notFound();
  if (error) {
    return (
      <ErrorView message="주문을 불러오지 못했습니다." onRetry={() => refetch()} variant="admin" />
    );
  }
  if (isPending) return <StatusView message="불러오는 중…" />;
  return <OrderDetailView order={data} onReload={refetch} />;
}
