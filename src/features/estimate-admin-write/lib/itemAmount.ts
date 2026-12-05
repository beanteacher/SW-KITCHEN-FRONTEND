import type { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";

// 줄 금액. 아직 숫자가 아닌 칸은 0 으로 본다
export const lineAmount = ({
  quantity,
  unitPrice,
}: Pick<EstimateWriteSchema.ItemValues, "quantity" | "unitPrice">) =>
  (Number(quantity) || 0) * (Number(unitPrice) || 0);

export const totalAmount = (
  items: Pick<EstimateWriteSchema.ItemValues, "quantity" | "unitPrice">[],
) => items.reduce((sum, item) => sum + lineAmount(item), 0);
