"use client";

import { usePathname } from "next/navigation";
import { useRequestedCount } from "@/entities/estimate";
import { useWaitingInquiryCount } from "@/entities/inquiry";
import { useClaimRequestedCount, usePaidCount } from "@/entities/order";
import { useMe } from "@/features/auth";
import AdminMenu from "./AdminMenu";

// 지금 주소로 고른 메뉴를 표시하고, 역할에 맞는 메뉴만 보여 준다. 주소를 읽으므로 Suspense 안에 둔다
// 개수(견적 요청·결제 완료 주문·반품·교환 신청·답변 대기 문의)는 처리한 뒤에 다시 읽는다
export default function AdminMenuWithPath() {
  const pathname = usePathname();
  const { data: me } = useMe();
  const { data: requestedCount } = useRequestedCount();
  const { data: paidCount } = usePaidCount();
  const { data: claimCount } = useClaimRequestedCount();
  const { data: waitingInquiryCount } = useWaitingInquiryCount();
  return (
    <AdminMenu
      activePath={pathname}
      role={me?.role}
      requestedCount={requestedCount}
      paidCount={paidCount}
      claimCount={claimCount}
      waitingInquiryCount={waitingInquiryCount}
    />
  );
}
