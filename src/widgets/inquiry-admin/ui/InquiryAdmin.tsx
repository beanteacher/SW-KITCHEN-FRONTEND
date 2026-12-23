"use client";

import { useSearchParams } from "next/navigation";
import { useMe } from "@/features/auth";
import { DisputeManager, InquiryManager } from "@/features/inquiry-admin";
import { AdminPageHeader, AdminTabLink } from "@/shared/ui/admin";

// 문의 관리. 분쟁 기록 탭은 관리자에게만 보인다 (실제로 막는 건 서버다)
export default function InquiryAdmin() {
  const { data: me } = useMe();
  const tab = useSearchParams().get("tab");
  const isAdmin = me?.role === "ADMIN";
  const showDispute = isAdmin && tab === "dispute";

  return (
    <>
      <AdminPageHeader title="문의 관리" />
      {isAdmin && (
        <nav aria-label="문의 관리 탭" className="mb-3.5 flex border-b border-admin-border">
          <AdminTabLink href="/admin/inquiry" active={!showDispute}>
            고객 문의
          </AdminTabLink>
          <AdminTabLink href="/admin/inquiry?tab=dispute" active={showDispute}>
            분쟁 기록
          </AdminTabLink>
        </nav>
      )}
      {showDispute ? <DisputeManager /> : <InquiryManager />}
    </>
  );
}
