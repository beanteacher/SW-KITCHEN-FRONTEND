import type { ProductDto } from "@/entities/product";

// 견적 품목으로 고를 수 없는 이유. 고를 수 있으면 null
export function optionBlockReason(
  option: ProductDto.AdminSummaryOption,
  addedOptionIds: ReadonlySet<number>,
) {
  if (addedOptionIds.has(option.id)) return "이미 품목에 있습니다. 품목 표에서 수량을 바꿔 주세요.";
  // 신제품은 재고를 세지 않아 늘 고를 수 있다
  if (option.stockQty != null && !option.visibleQty) return "판매 가능 수량이 없습니다.";
  return null;
}
