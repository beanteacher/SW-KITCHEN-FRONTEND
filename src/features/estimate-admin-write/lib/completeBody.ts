import type { EstimateDto } from "@/entities/estimate";
import type { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";

// 화면을 연 때의 견적서 시각. 그 사이 누가 먼저 완료했으면 서버가 409 로 막는다
export const basedOnOf = (
  estimate: Pick<EstimateDto.AdminEstimate, "quotedAt" | "revisedAt"> | null,
) => (estimate ? (estimate.revisedAt ?? estimate.quotedAt) : null);

const toItemBody = (item: EstimateWriteSchema.ItemValues): EstimateDto.ItemBody => {
  const quantity = Number(item.quantity);
  const custom =
    item.itemType === "CUSTOM"
      ? {
          itemType: "CUSTOM" as const,
          itemName: item.itemName.trim(),
          spec: item.spec.trim(),
          unitPrice: Number(item.unitPrice),
        }
      : {};
  // 저장된 줄은 번호로, 새 카탈로그 품목은 옵션 번호로 알린다. 카탈로그 품목의 품명·단가는 서버가 채운다
  if (item.id !== undefined) return { id: item.id, ...custom, quantity };
  if (item.productOptionId !== undefined)
    return { productOptionId: item.productOptionId, quantity };
  return { ...custom, quantity };
};

export function toCompleteBody(
  values: EstimateWriteSchema.FormValues,
  basedOn: string | null,
): EstimateDto.CompleteBody {
  const comment = values.staffComment.trim();
  return {
    basedOn,
    storeArea: Number(values.storeArea),
    kitchenArea: Number(values.kitchenArea),
    gasType: values.gasType,
    powerType: values.powerType,
    zipCode: values.zipCode,
    address: values.address.trim(),
    addressDetail: values.addressDetail.trim(),
    deliveryDate: values.deliveryDate || null,
    staffComment: comment || null,
    items: values.items.map(toItemBody),
  };
}
