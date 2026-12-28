"use client";

import { usePaidCount, usePendingRefundCount } from "@/entities/order";
import { AdminPageHeader, AdminTabLink } from "@/shared/ui/admin";
import { ORDER_TABS, type OrderTab, toOrderSearchParams } from "../lib/orderListFilters";
import { useOrderListSearchParams } from "../model/useOrderListSearchParams";
import OrderSearchBox from "./OrderSearchBox";
import OrderTable from "./OrderTable";
import RefundPendingList from "./RefundPendingList";

const TAB_LABEL: Record<OrderTab, string> = {
  deposit: "입금 대기",
  paid: "결제 완료",
  ready: "배송 준비 완료",
  shipping: "배송 중",
  delivered: "배송 완료",
  canceled: "주문 취소",
  refund: "환불 대기",
};

// 주문 관리: 주문 상태 탭 여섯 + [환불 대기]. 처음은 결제 완료 탭
export default function OrderManager() {
  const { filters, hrefWith, tabHref, search, reset } = useOrderListSearchParams();
  const { data: paidCount } = usePaidCount();
  const { data: refundCount } = usePendingRefundCount();
  const counts: Partial<Record<OrderTab, number>> = { paid: paidCount, refund: refundCount };
  const pageHref = (page: number) => hrefWith({ page });

  return (
    <>
      <AdminPageHeader title="주문 관리" />

      <nav aria-label="주문 관리 탭" className="mb-3.5 flex border-b border-admin-border">
        {ORDER_TABS.map((tab) => (
          <AdminTabLink
            key={tab}
            href={tabHref(tab)}
            active={filters.tab === tab}
            count={counts[tab]}
          >
            {TAB_LABEL[tab]}
          </AdminTabLink>
        ))}
      </nav>

      {filters.tab === "refund" ? (
        <RefundPendingList page={filters.page} pageHref={pageHref} />
      ) : (
        <>
          <OrderSearchBox
            // 주소가 바뀌면(초기화·뒤로 가기·탭) 칸을 주소 값으로 다시 채운다
            key={`${filters.keyword}|${filters.from}|${filters.to}`}
            keyword={filters.keyword}
            from={filters.from}
            to={filters.to}
            onSearch={search}
            onReset={reset}
          />
          <OrderTable
            params={toOrderSearchParams({ ...filters, tab: filters.tab })}
            searching={!!(filters.keyword || filters.from || filters.to)}
            pageHref={pageHref}
          />
        </>
      )}
    </>
  );
}
