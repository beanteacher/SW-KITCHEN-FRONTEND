import type { CartDto } from "@/entities/cart";

// 고를 수 있는 줄: 살 수 있고, 담은 수량이 남은 수량을 넘지 않는다
export function isPickable(item: CartDto.Item) {
  return item.purchasable && item.quantity <= item.maxQty;
}

export interface Summary {
  // 정상가 합 · 정상가 합 − 판매가 합 · 판매가 합
  listTotal: number;
  discount: number;
  saleTotal: number;
  // 할인율 (%). 할인이 없으면 0
  rate: number;
  count: number;
}

// 금액 칸: 고른 줄로 상품 금액·할인 금액·총 금액을 계산한다
export function summarize(
  items: Pick<CartDto.Item, "listPrice" | "salePrice" | "quantity">[],
): Summary {
  const listTotal = items.reduce((sum, item) => sum + item.listPrice * item.quantity, 0);
  const saleTotal = items.reduce((sum, item) => sum + item.salePrice * item.quantity, 0);
  const discount = listTotal - saleTotal;
  return {
    listTotal,
    discount,
    saleTotal,
    rate: discount > 0 ? Math.round((discount / listTotal) * 100) : 0,
    count: items.length,
  };
}

// 제조사마다 묶는다. 묶음 순서와 묶음 안 순서는 담은 순서
export function groupByManufacturer<T extends Pick<CartDto.Item, "manufacturer">>(items: T[]) {
  const groups = new Map<string, T[]>();
  items.forEach((item) =>
    groups.set(item.manufacturer, [...(groups.get(item.manufacturer) ?? []), item]),
  );
  return [...groups].map(([manufacturer, rows]) => ({ manufacturer, rows }));
}

// 장바구니 규격 "1260*800*1900" → "1,260×800×1,900 mm"
export function formatCartSpec(spec: string) {
  return `${spec
    .split("*")
    .map((value) => Number(value).toLocaleString("ko-KR"))
    .join("×")} mm`;
}
