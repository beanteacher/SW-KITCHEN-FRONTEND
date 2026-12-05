import { z } from "zod";
import { todayIso } from "@/shared/lib";

export * as EstimateWriteSchema from "./estimateWriteSchema";

// 서버와 같은 상한. 평수 칸은 입력한 글자 그대로 들고 있다가 보낼 때 숫자로 바꾼다
const AREA = /^\d{1,4}(\.\d)?$/;
const AREA_RANGE = "평수는 0.1~9,999.9평, 소수 첫째 자리까지입니다.";

const area = (emptyMessage: string) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    // 비었으면 위 문구 하나만 보인다
    .refine((value) => value === "" || (AREA.test(value) && Number(value) >= 0.1), AREA_RANGE);

const MAX_QTY = 999;
const MAX_PRICE = 999_999_999;

// 품목 한 줄. 숫자 칸은 숫자만 든 글자로 들고 있다. 카탈로그 품목의 품명·규격·단가는 서버가 채우므로 주문제작품만 검사한다
export const ItemSchema = z
  .object({
    // 화면에서 줄을 구분하는 값. 보내지 않는다
    key: z.string(),
    // 저장된 줄만 있다
    id: z.number().optional(),
    // 새로 넣은 카탈로그 품목만 있다
    productOptionId: z.number().optional(),
    itemType: z.enum(["NEW", "STOCK", "USED", "CUSTOM"]),
    itemName: z.string(),
    spec: z.string(),
    productCode: z.string().nullable(),
    quantity: z.string(),
    unitPrice: z.string(),
    // 지금 고객이 살 수 있는 수량. 신제품·주문제작품은 비어 있다
    visibleQty: z.number().nullable(),
  })
  .superRefine((item, ctx) => {
    const qty = Number(item.quantity);
    if (!/^\d+$/.test(item.quantity) || qty < 1 || qty > MAX_QTY) {
      ctx.addIssue({ code: "custom", path: ["quantity"], message: "수량은 1~999입니다." });
    }
    if (item.itemType !== "CUSTOM") return;
    const name = item.itemName.trim();
    if (!name)
      ctx.addIssue({ code: "custom", path: ["itemName"], message: "품명을 입력해 주세요." });
    else if (name.length > 100)
      ctx.addIssue({ code: "custom", path: ["itemName"], message: "품명은 100자 이하입니다." });
    const spec = item.spec.trim();
    if (!spec) ctx.addIssue({ code: "custom", path: ["spec"], message: "규격을 입력해 주세요." });
    else if (spec.length > 50)
      ctx.addIssue({ code: "custom", path: ["spec"], message: "규격은 50자 이하입니다." });
    if (item.unitPrice === "")
      ctx.addIssue({ code: "custom", path: ["unitPrice"], message: "단가를 입력해 주세요." });
    else if (Number(item.unitPrice) > MAX_PRICE)
      ctx.addIssue({
        code: "custom",
        path: ["unitPrice"],
        message: "단가는 0~999,999,999원입니다.",
      });
  });

export type ItemValues = z.infer<typeof ItemSchema>;

export const FormSchema = z.object({
  storeArea: area("매장 평수를 입력해 주세요."),
  kitchenArea: area("주방 평수를 입력해 주세요."),
  gasType: z.enum(["LNG", "LPG", "UNKNOWN"]),
  powerType: z.enum(["SINGLE", "THREE", "UNKNOWN"]),
  zipCode: z.string().regex(/^\d{5}$/, "주소를 검색해 주세요."),
  address: z.string().trim().min(1, "주소를 검색해 주세요.").max(200, "주소는 200자 이하입니다."),
  addressDetail: z
    .string()
    .trim()
    .min(1, "상세 주소를 입력해 주세요.")
    .max(50, "상세 주소는 50자 이하입니다."),
  // 비우면 정하지 않은 것이다
  deliveryDate: z
    .string()
    .refine(
      (value) => value === "" || value >= todayIso(),
      "납품 예정일은 오늘부터 고를 수 있습니다.",
    ),
  staffComment: z.string().max(2000, "담당자 의견은 2,000자 이하입니다."),
  items: z.array(ItemSchema).min(1, "품목을 넣어 주세요.").max(100, "품목은 100줄까지입니다."),
});

export type FormValues = z.infer<typeof FormSchema>;
