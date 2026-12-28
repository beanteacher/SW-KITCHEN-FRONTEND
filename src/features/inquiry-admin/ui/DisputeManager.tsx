"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDisputeRecords } from "@/entities/inquiry";
import { formatDate, formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import DisputePanel from "./DisputePanel";
import InquiryTable from "./InquiryTable";

// 분쟁 기록 목록 (관리자만). 최근 탈퇴순
export default function DisputeManager() {
  const pathname = usePathname();
  const page = Math.max(1, Number(useSearchParams().get("page")) || 1);
  const { data, isError, refetch } = useDisputeRecords(page);
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <>
      <div className="mb-2 flex items-center justify-between text-[13px]">
        <b>{data && `총 ${formatNumber(data.totalElements)}건`}</b>
        <span className="text-admin-sub">최근 탈퇴순</span>
      </div>
      <InquiryTable
        rows={data?.content.map((row) => ({
          ...row,
          registeredAt: row.inquiredAt,
          last: formatDate(row.expiresAt),
        }))}
        isError={isError}
        onRetry={() => refetch()}
        emptyMessage="분쟁 기록이 없습니다."
        lastHeading="보관 만료일"
        onOpen={setOpenId}
      />
      {data && (
        <div className="mt-5">
          <Pagination
            page={page}
            totalPages={data.totalPages}
            size="sm"
            getHref={(next) => `${pathname}?tab=dispute&page=${next}`}
          />
        </div>
      )}
      {openId !== null && <DisputePanel id={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}
