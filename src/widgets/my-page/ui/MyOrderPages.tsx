"use client";

import { useSearchParams } from "next/navigation";
import { useMyInfo } from "@/features/my-page";
import { ClaimForm, MyOrderDetail, MyOrderList } from "@/features/my-order";
import { StatusView } from "@/shared/ui";

// 마이페이지 주문 화면들. 취소·반품 환불 계좌의 예금주 처음 값으로 회원 이름을 같이 읽는다
const useMemberName = () => useMyInfo().data?.name ?? "";

export function MyOrderListPage() {
  const page = Math.max(1, Number(useSearchParams().get("page")) || 1);
  return <MyOrderList page={page} memberName={useMemberName()} />;
}

export function MyOrderDetailPage({ id }: { id: number }) {
  return <MyOrderDetail id={id} memberName={useMemberName()} />;
}

export function ClaimPage({ id }: { id: number }) {
  const { data: me, isPending } = useMyInfo();
  if (isPending) return <StatusView message="불러오는 중…" />;
  return <ClaimForm id={id} memberName={me?.name ?? ""} />;
}
