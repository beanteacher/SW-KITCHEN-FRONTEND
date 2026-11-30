"use client";

import Link from "next/link";
import { useState } from "react";
import {
  type EstimateDto,
  RequestSheet,
  estimateName,
  useAdminEstimate,
} from "@/entities/estimate";
import { toApiError } from "@/shared/api";
import { toast } from "@/shared/lib";
import { AdminButton, AdminErrorNotice, AdminModal, adminButtonClass } from "@/shared/ui/admin";
import { staleAssignNotice } from "../lib/assignFailure";
import { useAssignEstimate } from "../model/useAssignEstimate";

interface Props {
  // 목록에서 누른 줄. 비어 있으면 닫혀 있다
  row: EstimateDto.AdminSummary | null;
  onClose: () => void;
  // 목록이 옛것이라 맡지 못했을 때 (창을 닫고 표 위에 알린다)
  onStale: (notice: string) => void;
}

// 요청서를 읽기만 하는 넓은 창. [담당 배정]으로 맡으면 닫지 않고 휴대폰 번호가 보이는 상세로 바뀐다
export default function RequestSheetModal({ row, onClose, onStale }: Props) {
  return (
    <RequestSheetModalContent
      // 다른 줄을 열면 맡은 상태·오류를 처음으로
      key={row?.id ?? "closed"}
      row={row}
      onClose={onClose}
      onStale={onStale}
    />
  );
}

function RequestSheetModalContent({ row, onClose, onStale }: Props) {
  const { data: detail, isPending, isError, refetch } = useAdminEstimate(row?.id ?? null);
  const assign = useAssignEstimate();
  const [assigned, setAssigned] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = row ? estimateName(row.storeName, row.customerName) : "";

  const handleAssign = () => {
    if (!row) return;
    setError(null);
    assign.mutate(row.id, {
      onSuccess: () => {
        setAssigned(true);
        toast(`${name} 견적을 내 담당으로 배정했습니다.`);
      },
      onError: (cause) => {
        const apiError = toApiError(cause);
        const notice = staleAssignNotice(apiError.code, name);
        if (notice) {
          onStale(notice);
          return;
        }
        setError(`담당 배정하지 못했습니다. ${apiError.message}`);
      },
    });
  };

  const renderBody = () => {
    if (isError)
      return (
        <p role="status" className="py-16 text-center text-admin-sub">
          요청서를 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={() => refetch()}>
            다시 시도
          </AdminButton>
        </p>
      );
    if (isPending || !detail)
      return (
        <p role="status" className="py-16 text-center text-admin-sub">
          불러오는 중…
        </p>
      );
    return (
      <RequestSheet
        estimateId={detail.id}
        customerName={detail.customerName}
        customerPhone={detail.customerPhone}
        sheet={detail.request}
      />
    );
  };

  return (
    <AdminModal
      open={row !== null}
      onClose={onClose}
      wide
      title={`${name} 요청서`}
      description={assigned ? "고객에게 연락해 현장을 확인해 주세요." : undefined}
      actions={
        assigned ? (
          <Link href={`/admin/estimate/${row?.id}`} className={adminButtonClass()}>
            견적서 작성
          </Link>
        ) : (
          <AdminButton onClick={handleAssign} disabled={!detail || assign.isPending}>
            담당 배정
          </AdminButton>
        )
      }
    >
      {renderBody()}
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </AdminModal>
  );
}
