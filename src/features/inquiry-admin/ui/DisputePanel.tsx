"use client";

import { INQUIRY_KIND_LABEL, useDisputeRecord } from "@/entities/inquiry";
import { toApiError } from "@/shared/api";
import { formatDate, formatDateTime, formatPhone } from "@/shared/lib";
import { ErrorView, StatusView } from "@/shared/ui";
import { AdminInfoTable, AdminSidePanel } from "@/shared/ui/admin";
import PanelSection from "./PanelSection";

interface Props {
  id: number;
  onClose: () => void;
}

// 탈퇴한 고객의 분쟁 기록. 읽기만 한다
export default function DisputePanel({ id, onClose }: Props) {
  const { data: cached, error, isPending, isError, refetch } = useDisputeRecord(id);
  const missing = error && toApiError(error).status === 404;
  const data = missing ? undefined : cached;

  return (
    <AdminSidePanel
      open
      narrow
      onClose={onClose}
      title={data?.title ?? "분쟁 기록"}
      description={
        data &&
        `${INQUIRY_KIND_LABEL[data.kind]} · ${data.customerName} · ${formatDateTime(data.inquiredAt)}`
      }
    >
      {isPending && <StatusView message="불러오는 중…" />}
      {isError && (
        <ErrorView
          variant="admin"
          message={missing ? error.message : "분쟁 기록을 불러오지 못했습니다."}
          onRetry={() => refetch()}
        />
      )}
      {data && (
        <>
          <AdminInfoTable
            rows={[
              [{ label: "휴대폰 번호", value: formatPhone(data.phone) }],
              [{ label: "탈퇴 일시", value: formatDateTime(data.withdrawnAt) }],
              [{ label: "보관 만료일", value: formatDate(data.expiresAt) }],
            ]}
          />
          <PanelSection title="문의 내용">{data.body}</PanelSection>
          <PanelSection
            title="답변"
            note={[data.answeredByName, data.answeredAt && formatDateTime(data.answeredAt)]
              .filter(Boolean)
              .join(" · ")}
          >
            {data.answer ?? "답변 없음"}
          </PanelSection>
        </>
      )}
    </AdminSidePanel>
  );
}
