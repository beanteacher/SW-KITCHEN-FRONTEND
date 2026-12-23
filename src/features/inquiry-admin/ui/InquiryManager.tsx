"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  INQUIRY_KIND_LABEL,
  INQUIRY_STATUS_LABEL,
  type InquiryDto,
  InquiryStatusBadge,
  useAdminInquiries,
} from "@/entities/inquiry";
import { formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import { AdminButton, AdminSelect } from "@/shared/ui/admin";
import { parseInquiryFilter, toInquiryQuery } from "../lib/inquiryFilter";
import InquiryPanel from "./InquiryPanel";
import InquiryTable from "./InquiryTable";

const ALL = { value: "", label: "전체" } as const;
const KIND_OPTIONS: { value: InquiryDto.Kind | ""; label: string }[] = [
  ALL,
  { value: "GENERAL", label: INQUIRY_KIND_LABEL.GENERAL },
  { value: "AS", label: INQUIRY_KIND_LABEL.AS },
  { value: "CUSTOM", label: INQUIRY_KIND_LABEL.CUSTOM },
];
const STATUS_OPTIONS: { value: InquiryDto.Status | ""; label: string }[] = [
  ALL,
  { value: "WAITING", label: INQUIRY_STATUS_LABEL.WAITING },
  { value: "ANSWERED", label: INQUIRY_STATUS_LABEL.ANSWERED },
];

// 두 게시판을 합친 문의 목록. 종류와 상태를 함께 거르고 주소에 남긴다
export default function InquiryManager() {
  const router = useRouter();
  const pathname = usePathname();
  const filter = parseInquiryFilter(useSearchParams());
  const { data, isError, refetch } = useAdminInquiries(filter);
  const [openId, setOpenId] = useState<number | null>(null);

  const hrefOf = (next: InquiryDto.AdminSearchParams) => {
    const query = toInquiryQuery(next);
    return query ? `${pathname}?${query}` : pathname;
  };
  const apply = (next: Partial<InquiryDto.AdminSearchParams>) =>
    router.replace(hrefOf({ ...filter, page: 1, ...next }), { scroll: false });

  return (
    <>
      <div className="mb-5 flex items-center gap-2 border border-admin-line bg-white px-5 py-3 text-[13px]">
        <span className="font-semibold">문의 종류</span>
        <AdminSelect
          aria-label="문의 종류"
          options={KIND_OPTIONS}
          value={filter.kind ?? ""}
          onChange={(kind) => apply({ kind: kind || undefined })}
          className="mr-4 w-[155px]"
        />
        <span className="font-semibold">답변 상태</span>
        <AdminSelect
          aria-label="답변 상태"
          options={STATUS_OPTIONS}
          value={filter.status ?? ""}
          onChange={(status) => apply({ status: status || undefined })}
          className="mr-4 w-[155px]"
        />
        <AdminButton
          variant="outline"
          onClick={() => apply({ kind: undefined, status: undefined })}
        >
          초기화
        </AdminButton>
      </div>

      <div className="mb-2 flex items-center justify-between text-[13px]">
        <b>{data && `총 ${formatNumber(data.totalElements)}건`}</b>
        <span className="text-admin-sub">
          {filter.status === "WAITING" ? "오래된 등록순" : "최신 등록순"}
        </span>
      </div>
      <InquiryTable
        rows={data?.content.map((row) => ({
          ...row,
          registeredAt: row.createdAt,
          last: <InquiryStatusBadge variant="admin" status={row.status} />,
        }))}
        isError={isError}
        onRetry={() => refetch()}
        emptyMessage="조건에 맞는 문의가 없습니다."
        lastHeading="답변 상태"
        onOpen={setOpenId}
      />
      {data && (
        <div className="mt-5">
          <Pagination
            page={filter.page}
            totalPages={data.totalPages}
            size="sm"
            getHref={(page) => hrefOf({ ...filter, page })}
          />
        </div>
      )}
      {openId !== null && <InquiryPanel id={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}
