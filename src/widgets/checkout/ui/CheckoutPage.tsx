"use client";

import { notFound, useSearchParams } from "next/navigation";
import { useCart } from "@/entities/cart";
import { useDeliveryAddresses } from "@/entities/delivery-address";
import { useMyEstimate } from "@/entities/estimate";
import { CheckoutForm, type CheckoutTarget } from "@/features/checkout";
import { useMyInfo } from "@/features/my-page";
import { ApiError } from "@/shared/api";
import { useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, StatusView } from "@/shared/ui";

// 주문서. 장바구니 주문 ?optionIds=1,2 · 견적 주문 ?estimate=7
// 회원 정보·배송지·주문 상품을 모두 읽은 뒤 폼을 그린다 (폼의 처음 값이 이것들로 정해진다)
export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const estimateId = Number(searchParams.get("estimate")) || null;
  const optionIds = (searchParams.get("optionIds") ?? "")
    .split(",")
    .map(Number)
    .filter((id) => id > 0);

  const me = useMyInfo();
  const addresses = useDeliveryAddresses();
  const cart = useCart();
  const estimate = useMyEstimate(estimateId ?? 0, estimateId !== null);
  const queries = estimateId ? [me, addresses, estimate] : [me, addresses, cart];
  const error = queries.find((query) => query.error)?.error ?? null;
  const redirecting = useRedirectWhenNotCustomer(error);

  if (!estimateId && optionIds.length === 0) notFound();
  if (error instanceof ApiError && error.status === 404) notFound();
  const body = () => {
    if (redirecting || queries.some((query) => query.isPending))
      return <StatusView message="불러오는 중…" />;
    if (error)
      return (
        <ErrorView
          message="주문서를 불러오지 못했습니다."
          onRetry={() => queries.forEach((query) => query.refetch())}
        />
      );

    let target: CheckoutTarget;
    if (estimateId) {
      const detail = estimate.data!;
      // 견적 완료이고 진행 중인 주문이 없을 때만 결제한다
      if (detail.status !== "QUOTED" || detail.orderId !== null || !detail.estimate) notFound();
      target = { kind: "estimate", detail };
    } else {
      // 장바구니에서 고른 줄. 그 사이 빠진 줄은 건너뛴다
      const items = optionIds.flatMap(
        (id) => cart.data?.items.filter((item) => item.productOptionId === id) ?? [],
      );
      if (items.length === 0) notFound();
      target = { kind: "cart", items };
    }

    return (
      <CheckoutForm
        target={target}
        member={{ name: me.data?.name ?? "", phone: me.data?.phone ?? "" }}
        addresses={addresses.data ?? []}
      />
    );
  };

  return (
    <div className="mx-auto max-w-[1050px] px-4 pt-10 pb-20">
      <h1 className="mb-7 text-center text-[28px] font-bold">주문서</h1>
      {body()}
    </div>
  );
}
