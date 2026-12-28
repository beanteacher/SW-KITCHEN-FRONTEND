import { StoreStatusLabel } from "@/shared/ui";
import { AdminStamp } from "@/shared/ui/admin";
import { INQUIRY_STATUS_COLOR, INQUIRY_STATUS_LABEL } from "../config/inquiryLabel";
import type { InquiryDto } from "../model/dto/inquiryDto";

interface Props {
  status: InquiryDto.Status;
  // 관리 화면은 각진 도장형(굵은 테두리·굵은 글자)
  variant?: "store" | "admin";
}

export default function InquiryStatusBadge({ status, variant = "store" }: Props) {
  const Label = variant === "admin" ? AdminStamp : StoreStatusLabel;
  return <Label color={INQUIRY_STATUS_COLOR[status]}>{INQUIRY_STATUS_LABEL[status]}</Label>;
}
