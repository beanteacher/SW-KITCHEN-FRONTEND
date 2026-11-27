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
});

export type FormValues = z.infer<typeof FormSchema>;
