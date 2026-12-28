import type { OrderDto } from "@/entities/order";

export const CLAIM_TABS: readonly OrderDto.ClaimStatus[] = ["REQUESTED", "APPROVED", "REJECTED"];

// 주소 ?tab=approved&page=2. 처음은 신청 탭이고 주소에 남기지 않는다
export function parseClaimListParams(searchParams: URLSearchParams) {
  const tab =
    CLAIM_TABS.find((status) => status.toLowerCase() === searchParams.get("tab")) ?? "REQUESTED";
  const page = Number(searchParams.get("page"));
  return { tab, page: Number.isInteger(page) && page > 1 ? page : 1 };
}

export function toClaimListQuery({ tab, page }: { tab: OrderDto.ClaimStatus; page: number }) {
  const params = new URLSearchParams();
  if (tab !== "REQUESTED") params.set("tab", tab.toLowerCase());
  if (page > 1) params.set("page", String(page));
  return params.toString();
}

// 상품 칸: "튀김기 2조 1개", 여러 품목이면 " 외 N건"
export function claimItemsLabel(items: { itemName: string; quantity: number }[]) {
  const [first, ...rest] = items;
  if (!first) return "";
  const label = `${first.itemName} ${first.quantity}개`;
  return rest.length ? `${label} 외 ${rest.length}건` : label;
}

// 교환인데 재고품·중고품의 남은 수량이 신청 수량보다 적으면 승인할 수 없다
export const isStockShort = (claim: Pick<OrderDto.AdminClaimDetail, "claimType" | "items">) =>
  claim.claimType === "EXCHANGE" &&
  claim.items.some((item) => item.visibleQty !== null && item.visibleQty < item.quantity);
