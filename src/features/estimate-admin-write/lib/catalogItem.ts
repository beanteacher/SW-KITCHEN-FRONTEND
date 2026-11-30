import { formatSpec, type ProductDto } from "@/entities/product";
import type { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";
import { newLineKey } from "./writeFormValues";

// 고른 옵션을 품목 한 줄로. 수량 1, 단가는 지금 판매가 (처음 견적 완료할 때 서버가 고정한다)
export function toCatalogItem(
  product: ProductDto.AdminSummary,
  option: ProductDto.AdminSummaryOption,
): EstimateWriteSchema.ItemValues {
  return {
    key: newLineKey(),
    productOptionId: option.id,
    itemType: product.salesType ?? "NEW",
    itemName: product.name ?? "",
    spec: formatSpec(option),
    productCode: option.productCode ?? null,
    quantity: "1",
    unitPrice: String(option.salePrice ?? 0),
    visibleQty: option.visibleQty ?? null,
  };
}
