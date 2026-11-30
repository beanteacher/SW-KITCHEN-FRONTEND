import type { EstimateDto } from "@/entities/estimate";
import type { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";

// 화면에서 줄을 구분하는 값
export const newLineKey = () => crypto.randomUUID();

// 처음 작성이면 요청서 값을, 견적서가 있으면 견적서 값을 채운다. 전기를 모르면(비어 있으면) 미확인
export function toWriteFormValues(
  request: EstimateDto.Sheet,
  estimate: EstimateDto.AdminEstimate | null,
): EstimateWriteSchema.FormValues {
  const site = estimate ?? request;
  return {
    storeArea: String(site.storeArea),
    kitchenArea: String(site.kitchenArea),
    gasType: site.gasType,
    powerType: site.powerType ?? "UNKNOWN",
    zipCode: site.zipCode,
    address: site.address,
    addressDetail: site.addressDetail,
    deliveryDate: estimate?.deliveryDate ?? "",
    staffComment: estimate?.staffComment ?? "",
    // 서버가 준 줄 순서 그대로 (완료 때 품명·규격순으로 정렬해 저장한 순서)
    items: (estimate?.items ?? []).map((item) => ({
      key: newLineKey(),
      id: item.id,
      // 패널에서 이미 넣은 상품 코드를 "추가됨"으로 보이는 데 쓴다. 서버에는 id 만 보낸다
      productOptionId: item.productOptionId ?? undefined,
      itemType: item.itemType,
      itemName: item.itemName,
      spec: item.spec,
      productCode: item.productCode,
      quantity: String(item.quantity),
      unitPrice: String(item.unitPrice),
      visibleQty: item.visibleQty,
    })),
  };
}
