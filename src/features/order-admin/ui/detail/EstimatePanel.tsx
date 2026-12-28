"use client";

import {
  estimateName,
  formatArea,
  GAS_TYPE_LABEL,
  POWER_TYPE_LABEL,
  useAdminEstimate,
} from "@/entities/estimate";
import { formatDateTime } from "@/shared/lib";
import { ErrorView, StatusView } from "@/shared/ui";
import { AdminInfoTable, AdminSection, AdminSidePanel } from "@/shared/ui/admin";
import ItemsTable from "./ItemsTable";

interface Props {
  estimateId: number | null;
  title: string;
  onClose: () => void;
}

const DASH = <span className="text-admin-muted">-</span>;

// [견적서 조회]: 화면을 옮기지 않고 고객이 결제한 견적서를 읽기만 한다
export default function EstimatePanel({ estimateId, title, onClose }: Props) {
  const { data, isPending, isError, refetch } = useAdminEstimate(estimateId);
  const estimate = data?.estimate;

  const renderBody = () => {
    if (isError)
      return (
        <ErrorView
          variant="admin"
          onRetry={() => refetch()}
          message="견적서를 불러오지 못했습니다."
        />
      );
    if (isPending || !data) return <StatusView message="불러오는 중…" />;
    if (!estimate) return <StatusView message="견적서가 없습니다." />;
    return (
      <>
        <AdminSection title="견적">
          <AdminInfoTable
            rows={[
              [
                { label: "고객", value: data.customerName },
                { label: "견적 담당", value: data.staffName ?? DASH },
              ],
              [
                { label: "견적일", value: formatDateTime(estimate.quotedAt) },
                {
                  label: "견적 수정일",
                  value: estimate.revisedAt ? formatDateTime(estimate.revisedAt) : DASH,
                },
              ],
            ]}
          />
        </AdminSection>
        <AdminSection title="현장 확인 정보">
          <AdminInfoTable
            rows={[
              [
                {
                  label: "설치 주소",
                  value: `(${estimate.zipCode}) ${estimate.address} ${estimate.addressDetail}`,
                },
              ],
              [
                { label: "매장 평수", value: formatArea(estimate.storeArea) },
                { label: "주방 평수", value: formatArea(estimate.kitchenArea) },
              ],
              [
                { label: "가스", value: GAS_TYPE_LABEL[estimate.gasType] },
                {
                  label: "전기",
                  value: estimate.powerType ? POWER_TYPE_LABEL[estimate.powerType] : DASH,
                },
              ],
              [{ label: "납품 예정일", value: estimate.deliveryDate ?? DASH }],
            ]}
          />
        </AdminSection>
        <AdminSection title="품목" note={`${estimate.items.length}건`}>
          <ItemsTable
            rows={estimate.items.map((item) => ({ ...item, key: item.id }))}
            total={estimate.totalAmount}
          />
        </AdminSection>
        <AdminSection title="담당자 의견">
          <p className="min-h-12 border border-admin-line bg-white px-3 py-2 leading-[1.6] whitespace-pre-wrap">
            {estimate.staffComment || DASH}
          </p>
        </AdminSection>
      </>
    );
  };

  return (
    <AdminSidePanel
      open={estimateId !== null}
      onClose={onClose}
      title={data ? `${estimateName(data.request.storeName, data.customerName)} 견적서` : title}
    >
      {estimateId !== null && renderBody()}
    </AdminSidePanel>
  );
}
