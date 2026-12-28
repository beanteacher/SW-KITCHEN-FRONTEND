import { z } from "zod";

export * as CheckoutSchema from "./checkoutSchema";

// 받는 사람·배송지 칸. 문구는 서버 검사 문구와 같다
export const FormSchema = z
  .object({
    recipientName: z
      .string()
      .trim()
      .min(1, "받는 사람을 입력해 주세요.")
      .max(20, "받는 사람은 20자 이하입니다."),
    recipientPhone: z
      .string()
      .min(1, "휴대폰 번호를 입력해 주세요.")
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
    deliveryRequest: z.string().max(100, "배송 요청 사항은 100자 이하입니다."),
    paymentMethod: z.enum(["CARD", "VIRTUAL_ACCOUNT"]),
    escrow: z.boolean(),
    // 주문제작품이 없는 주문은 처음부터 true
    customAgreed: z.boolean().refine((agreed) => agreed, "주문제작품 안내에 동의해 주세요."),
    save: z.boolean(),
    saveLabel: z.string().trim().max(30, "배송지 이름은 30자 이하입니다."),
    saveAsDefault: z.boolean(),
  })
  // 배송지 목록에 저장할 때만 배송지 이름이 필수다
  .refine((values) => !values.save || values.saveLabel.length > 0, {
    path: ["saveLabel"],
    message: "배송지 이름을 입력해 주세요.",
  });

export type FormValues = z.infer<typeof FormSchema>;
