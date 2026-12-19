import { AdminStamp } from "@/shared/ui/admin";
import {
  CLAIM_STATUS_COLOR,
  CLAIM_STATUS_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
} from "../config/orderLabel";
import type { OrderDto } from "../model/dto/orderDto";

// 관리 화면 주문 상태 도장
export function OrderStatusStamp({ status }: { status: OrderDto.Status }) {
  return <AdminStamp color={STATUS_COLOR[status]}>{STATUS_LABEL[status]}</AdminStamp>;
}

// 관리 화면 반품·교환 신청 상태 도장
export function ClaimStatusStamp({ status }: { status: OrderDto.ClaimStatus }) {
  return <AdminStamp color={CLAIM_STATUS_COLOR[status]}>{CLAIM_STATUS_LABEL[status]}</AdminStamp>;
}
