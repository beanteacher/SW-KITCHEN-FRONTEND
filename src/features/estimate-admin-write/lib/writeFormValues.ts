import type { EstimateDto } from "@/entities/estimate";
import type { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";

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
  };
}
