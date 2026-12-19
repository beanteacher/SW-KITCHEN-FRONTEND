import { z } from "zod";

export * as DeliveryAddressSchema from "./deliveryAddressSchema";

// 칸 문구는 서버 검사 문구와 같다
export const FormSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "배송지 이름을 입력해 주세요.")
    .max(30, "배송지 이름은 30자 이하입니다."),
  recipientName: z
    .string()
    .trim()
    .min(1, "받는 사람을 입력해 주세요.")
    .max(20, "받는 사람은 20자 이하입니다."),
  recipientPhone: z
    .string()
    .min(1, "휴대폰 번호를 입력해 주세요.")
    // 비었으면 위 문구 하나만 보인다
    .refine(
      (value) => value === "" || /^01\d{8,9}$/.test(value),
      "휴대폰 번호 형식이 맞지 않습니다.",
    ),
  zipCode: z.string().min(1, "주소를 검색해 주세요."),
  address: z.string(),
  addressDetail: z
    .string()
    .trim()
    .min(1, "상세 주소를 입력해 주세요.")
    .max(50, "상세 주소는 50자 이하입니다."),
  isDefault: z.boolean(),
});

export type FormValues = z.infer<typeof FormSchema>;
