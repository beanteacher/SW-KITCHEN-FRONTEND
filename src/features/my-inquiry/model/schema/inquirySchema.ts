import { z } from "zod";
import type { InquiryDto } from "@/entities/inquiry";

export * as InquirySchema from "./inquirySchema";

// 공백·줄바꿈만 있으면 빈칸이다. 내용은 고객이 쓴 줄바꿈·빈칸을 그대로 보낸다
export const FormSchema = z.object({
  // 고르지 않았으면 빈 문자열
  kind: z
    .union([z.enum(["GENERAL", "AS", "CUSTOM"]), z.literal("")])
    .refine((value) => value !== "", "문의 종류를 선택해 주세요."),
  title: z
    .string()
    .refine((value) => value.trim() !== "", "제목을 입력해 주세요.")
    .max(200, "제목은 200자 이하입니다."),
  body: z
    .string()
    .refine((value) => value.trim() !== "", "내용을 입력해 주세요.")
    .max(10000, "내용은 10,000자 이하입니다."),
});

export type FormValues = z.input<typeof FormSchema>;

// 주문제작 문의는 종류가 하나라 고르지 않는다
export const emptyValues = (board: InquiryDto.Board): FormValues => ({
  kind: board === "CUSTOM" ? "CUSTOM" : "",
  title: "",
  body: "",
});

export const toCreateBody = ({ kind, title, body }: FormValues): InquiryDto.CreateBody => ({
  kind: kind as InquiryDto.Kind,
  title: title.trim(),
  body,
});
