"use client";

import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { useEffect } from "react";
import { OrderApi, orderKeys, paymentMethodLabel } from "@/entities/order";
import { ApiError } from "@/shared/api";
import { cn, formatPrice, toast, useRedirectWhenNotCustomer, formatStoreDay } from "@/shared/lib";
import { ErrorView, StatusView, storeButtonClass } from "@/shared/ui";

// 주문 완료. 결제 확인 응답(주문 상세)으로 그린다. 새로 고침하면 상세를 다시 읽는다
export default function OrderComplete({ orderId }: { orderId: number }) {
  const router = useRouter();
  const {
    data: order,
    error,
    isPending,
    refetch,
  } = useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => OrderApi.detail(orderId),
    retry: false,
  });
  const redirecting = useRedirectWhenNotCustomer(error);

  const canceled = order?.status === "CANCELED";
  useEffect(() => {
    if (canceled) router.replace(`/my/order/${orderId}`);
  }, [canceled, orderId, router]);

  if (error instanceof ApiError && error.status === 404) notFound();
  if (isPending || redirecting || canceled) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="주문을 불러오지 못했습니다." onRetry={() => refetch()} />;

  const account = order.virtualAccount;
  const awaiting = order.status === "AWAITING_DEPOSIT" && account;

  const copy = async () => {
    if (!account) return;
    await navigator.clipboard.writeText(account.accountNo);
    toast("계좌 번호를 복사했습니다.");
  };

  return (
    <div className="mx-auto max-w-[560px] px-4 pt-[72px] pb-20 text-center">
      <div className="mx-auto mb-[18px] grid size-14 place-items-center rounded-full bg-[#1a1b1f] text-white">
        <Check className="size-7" strokeWidth={2.5} aria-hidden />
      </div>
      <h1 className="mb-2.5 text-2xl font-bold">
        {awaiting ? "주문이 접수되었습니다" : "주문이 완료되었습니다"}
      </h1>
      <p className="leading-[1.7] text-[#666]">
        {awaiting ? "입금 확인 후 주문이 완료됩니다." : "배송 준비가 되면 담당자가 연락드립니다."}
      </p>
      <dl className="mt-7 rounded-md border border-[#ebebeb] px-5 py-1 text-left">
        <Line label="주문 번호">{order.orderNo}</Line>
        {awaiting ? (
          <>
            <Line label="입금 금액">
              <b>{formatPrice(order.totalAmount)}</b>
            </Line>
            <Line label="입금 계좌">
              {account.bankName}
              <br />
              <span className="whitespace-nowrap">
                {account.accountNo}
                <button
                  type="button"
                  onClick={copy}
                  className="ml-2 h-6 rounded-[4px] border border-[#d0d0d0] bg-white px-2 text-xs"
                >
                  복사
                </button>
              </span>
              <br />
              <small className="text-[#8a8a8a]">예금주 {account.holder}</small>
            </Line>
            {account.dueAt && (
              <Line label="입금 기한">
                <span className="font-bold text-[#c62f35]">
                  {formatStoreDay(account.dueAt)} 자정까지
                </span>
              </Line>
            )}
          </>
        ) : (
          <>
            <Line label="결제 금액">{formatPrice(order.totalAmount)}</Line>
            <Line label="결제 수단">{paymentMethodLabel(order)}</Line>
          </>
        )}
      </dl>
      {awaiting && (
        <p className="mx-0.5 mt-1.5 text-left text-xs text-[#8a8a8a]">
          주문 금액과 입금액이 다르면 입금 처리되지 않습니다.
        </p>
      )}
      <div className="mt-8 flex justify-center gap-2">
        <Link
          href="/product/new"
          className={cn(storeButtonClass({ variant: "line" }), "min-w-[130px]")}
        >
          쇼핑 계속하기
        </Link>
        <Link href={`/my/order/${order.id}`} className={cn(storeButtonClass(), "min-w-[130px]")}>
          주문 상세 보기
        </Link>
      </div>
    </div>
  );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex py-3 tabular-nums [&+&]:border-t [&+&]:border-[#f2f2f2]">
      <dt className="w-[110px] flex-none text-[#8a8a8a]">{label}</dt>
      <dd className="flex-1">{children}</dd>
    </div>
  );
}
