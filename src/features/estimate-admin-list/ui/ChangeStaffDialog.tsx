"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  EstimateApi,
  type EstimateDto,
  estimateKeys,
  estimateName,
  useAdminEstimate,
} from "@/entities/estimate";
import { useStaffList } from "@/entities/member";
import { toApiError } from "@/shared/api";
import { toast } from "@/shared/lib";
import { Dialog } from "@/shared/ui";
import { AdminRetryError, AdminButton, AdminErrorNotice, AdminSelect } from "@/shared/ui/admin";
import { withEuro } from "../lib/withEuro";

interface Props {
  // 고른 줄. 비어 있으면 닫혀 있다
  row: EstimateDto.AdminSummary | null;
  onClose: () => void;
}

// 관리자가 담당자를 바꾼다. 지금 담당자·정지한 직원은 고를 수 없다
export default function ChangeStaffDialog({ row, onClose }: Props) {
  return <ChangeStaffDialogContent key={row?.id ?? "closed"} row={row} onClose={onClose} />;
}

function ChangeStaffDialogContent({ row, onClose }: Props) {
  const queryClient = useQueryClient();
  const { data: staffList = [], isError: staffError, refetch: retryStaff } = useStaffList();
  // 목록 줄에는 담당자 번호가 없어 상세에서 받는다 (같은 이름의 직원이 있어도 지금 담당을 정확히 가린다)
  const { data: detail } = useAdminEstimate(row?.id ?? null);
  const [staffId, setStaffId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const change = useMutation({
    mutationFn: (next: number) => EstimateApi.changeStaff(row?.id ?? 0, next),
    onSettled: () => queryClient.invalidateQueries({ queryKey: estimateKeys.admin() }),
  });

  const options = staffList.map((staff) => {
    const current = staff.id === detail?.staffId;
    const suspended = staff.status === "SUSPENDED";
    const note = current ? " — 지금 담당" : suspended ? " — 정지" : "";
    return {
      value: staff.id,
      label: `${staff.name} (${staff.userId})${note}`,
      disabled: current || suspended,
    };
  });
  const picked = staffList.find((staff) => staff.id === staffId);

  const handleChange = () => {
    if (!staffId) return;
    setError(null);
    change.mutate(staffId, {
      onSuccess: () => {
        toast(`담당자를 ${withEuro(picked?.name ?? "")} 변경했습니다.`);
        onClose();
      },
      onError: (cause) => setError(`담당자를 변경하지 못했습니다. ${toApiError(cause).message}`),
    });
  };

  return (
    <Dialog
      open={row !== null}
      onClose={onClose}
      title="담당자 변경"
      actions={
        <>
          <AdminButton variant="outline" onClick={onClose}>
            취소
          </AdminButton>
          <AdminButton disabled={!staffId || change.isPending} onClick={handleChange}>
            변경
          </AdminButton>
        </>
      }
    >
      {row && (
        <p className="mb-3">
          <b className="text-ink">{estimateName(row.storeName, row.customerName)}</b> 견적의 지금
          담당은 <b className="text-ink">{row.staffName}</b>입니다. 변경하면 새 담당자의 목록에만
          보입니다.
        </p>
      )}
      <p className="mb-1 text-xs font-semibold text-admin-text">새 담당자</p>
      <AdminSelect
        aria-label="새 담당자"
        options={options}
        value={staffId}
        placeholder="담당자를 골라 주세요"
        onChange={setStaffId}
      />
      {staffError && (
        <AdminRetryError message="담당자를 불러오지 못했습니다." onRetry={retryStaff} />
      )}
      <p className="mt-1 text-xs text-admin-muted">정지한 직원은 고를 수 없습니다.</p>
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}
