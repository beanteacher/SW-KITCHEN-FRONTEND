import type { InquiryDto } from "../model/dto/inquiryDto";

export const INQUIRY_KIND_LABEL: Record<InquiryDto.Kind, string> = {
  GENERAL: "일반",
  AS: "A/S",
  CUSTOM: "주문제작",
};

export const INQUIRY_STATUS_LABEL: Record<InquiryDto.Status, string> = {
  WAITING: "답변 대기",
  ANSWERED: "답변 완료",
};

export const INQUIRY_STATUS_COLOR: Record<InquiryDto.Status, string> = {
  WAITING: "#1a1b1f",
  ANSWERED: "#1e7b3c",
};
