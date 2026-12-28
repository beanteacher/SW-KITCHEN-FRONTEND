import type { OrderDto } from "@/entities/order";

// 주문 관리 탭. [환불 대기]는 주문 상태가 아니라 이체할 환불 목록이다
export type OrderTab =
  "deposit" | "paid" | "ready" | "shipping" | "delivered" | "canceled" | "refund";

export const ORDER_TABS: readonly OrderTab[] = [
  "deposit",
  "paid",
  "ready",
  "shipping",
  "delivered",
  "canceled",
  "refund",
];

// 처음 열면 지금 처리할 결제 완료 탭이다. 이 탭은 주소에 남기지 않는다
export const DEFAULT_TAB: OrderTab = "paid";

export const TAB_STATUS: Record<Exclude<OrderTab, "refund">, OrderDto.AdminStatus> = {
  deposit: "AWAITING_DEPOSIT",
  paid: "PAID",
  ready: "READY",
  shipping: "SHIPPING",
  delivered: "DELIVERED",
  canceled: "CANCELED",
};

// 주문 상세 [← 목록]은 그 주문 상태의 탭으로 간다
export function tabOfStatus(status: OrderDto.Status): OrderTab {
  const found = Object.entries(TAB_STATUS).find(([, value]) => value === status);
  return (found?.[0] as OrderTab | undefined) ?? DEFAULT_TAB;
}

export interface OrderListFilters {
  tab: OrderTab;
  keyword: string;
  from: string;
  to: string;
  page: number;
}

export const PAGE_SIZE = 20;

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// 주소를 손으로 고쳐 이상한 값이 들어오면 그 조건은 없는 것으로 본다
export function parseOrderListFilters(searchParams: URLSearchParams): OrderListFilters {
  const tab = ORDER_TABS.find((item) => item === searchParams.get("tab")) ?? DEFAULT_TAB;
  const page = Number(searchParams.get("page"));
  const date = (key: string) => {
    const value = searchParams.get(key) ?? "";
    return DATE.test(value) ? value : "";
  };
  return {
    tab,
    keyword: searchParams.get("keyword")?.trim().slice(0, 20) ?? "",
    from: date("from"),
    to: date("to"),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

// 빈 값, 기본 탭, 1페이지는 주소에서 뺀다. 환불 대기 탭은 검색 조건이 없다
export function toOrderListQuery(filters: OrderListFilters) {
  const params = new URLSearchParams();
  if (filters.tab !== DEFAULT_TAB) params.set("tab", filters.tab);
  if (filters.tab !== "refund") {
    if (filters.keyword) params.set("keyword", filters.keyword);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
  }
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

// 서버로 보내는 조건 (주문 상태 탭만)
export function toOrderSearchParams(
  filters: OrderListFilters & { tab: Exclude<OrderTab, "refund"> },
): OrderDto.AdminSearchParams {
  return {
    status: TAB_STATUS[filters.tab],
    keyword: filters.keyword || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    page: filters.page,
    size: PAGE_SIZE,
  };
}

// 상품 칸: 장바구니 주문은 "대표 품명 외 N건", 견적 주문은 "{견적 이름} 견적"
export function orderItemsLabel(
  row: Pick<OrderDto.AdminSummary, "representativeItemName" | "itemCount">,
  estimateTitle: string | null,
) {
  if (estimateTitle) return `${estimateTitle} 견적`;
  return row.itemCount > 1
    ? `${row.representativeItemName} 외 ${row.itemCount - 1}건`
    : row.representativeItemName;
}
