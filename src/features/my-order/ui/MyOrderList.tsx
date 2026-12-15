"use client";

import { Refrigerator } from "lucide-react";
import Link from "next/link";
import { STATUS_LABEL, useMyOrders } from "@/entities/order";
import { cn, formatPrice, formatStoreDay, useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, Pagination, StatusView, storeButtonClass } from "@/shared/ui";
import OrderActions from "./OrderActions";

interface Props {
  page: number;
  memberName: string;
}

// SCR-028 주문 내역 (무신사형): 주문 한 건이 한 칸
export default function MyOrderList({ page, memberName }: Props) {
  const { data, error, isPending, refetch } = useMyOrders(page);
  const redirecting = useRedirectWhenNotCustomer(error);

  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error)
    return <ErrorView message="주문 내역을 불러오지 못했습니다." onRetry={() => refetch()} />;

  const orders = data.content;
  return (
    <>
      <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold">
        주문 내역
        <small className="text-[13px] font-normal text-[#8a8a8a]">{data.totalElements}건</small>
      </h2>
      {orders.length === 0 ? (
        <div className="border-t-2 border-b border-t-black border-b-[#ebebeb] py-20 text-center text-[#666]">
          <p className="mb-2 text-base">주문한 상품이 없습니다.</p>
          <p className="mb-5 text-xs text-[#8a8a8a]">견적서로 결제한 주문도 여기에 나옵니다.</p>
          <Link
            href="/product/new"
            className={cn(
              storeButtonClass({ variant: "line", size: "sm" }),
              "h-[34px] px-3 text-[13px]",
            )}
          >
            신제품 보러 가기
          </Link>
        </div>
      ) : (
        <ul className="border-t-2 border-black">
          {orders.map((order) => (
            <li key={order.id} className="border-b border-[#ebebeb] py-6">
              <div className="flex items-center justify-between">
                <b className="text-base">{formatStoreDay(order.createdAt)}</b>
                <Link href={`/my/order/${order.id}`} className="text-[13px] text-[#555] underline">
                  주문 상세
                </Link>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#666]">
                {STATUS_LABEL[order.status]}
              </p>
              <div className="mt-3 flex gap-3.5">
                <span className="grid h-[86px] w-[72px] flex-none place-items-center overflow-hidden rounded-[4px] bg-[#f5f5f5] text-[#b5b5b5]">
                  {order.representativeImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={order.representativeImageUrl}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <Refrigerator className="w-[55%]" strokeWidth={1.5} aria-hidden />
                  )}
                </span>
                <div className="min-w-0 text-sm leading-normal">
                  <p className="text-[15px]">
                    {order.representativeItemName}
                    {order.itemCount > 1 && ` 외 ${order.itemCount - 1}건`}
                  </p>
                  {order.estimateName && (
                    <p className="text-[13px] text-[#8a8a8a]">
                      {order.estimateName.storeName?.trim() || "상호 미정"} 견적
                    </p>
                  )}
                  <p className="text-[13px] text-[#8a8a8a] tabular-nums">
                    주문 번호 {order.orderNo}
                  </p>
                  <p className="mt-0.5 text-base font-bold tabular-nums">
                    {formatPrice(order.totalAmount)}
                  </p>
                </div>
              </div>
              <OrderActions order={order} memberName={memberName} layout="list" />
            </li>
          ))}
        </ul>
      )}
      {data.totalPages > 1 && (
        <div className="mt-10">
          <Pagination
            page={page}
            totalPages={data.totalPages}
            getHref={(next) => `/my/order?page=${next}`}
          />
        </div>
      )}
    </>
  );
}
