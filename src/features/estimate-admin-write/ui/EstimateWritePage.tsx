"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAdminEstimate } from "@/entities/estimate";
import { ApiError } from "@/shared/api";
import { ErrorView, StatusView } from "@/shared/ui";
import { adminButtonClass } from "@/shared/ui/admin";
import EstimateWriteForm from "./EstimateWriteForm";

const BACK = { href: "/admin/estimate/request?tab=assigned", label: "← 목록" };

function Notice({ message, back = BACK }: { message: string; back?: typeof BACK }) {
  return (
    <StatusView
      message={message}
      action={
        <Link href={back.href} className={adminButtonClass({ variant: "outline" })}>
          {back.label}
        </Link>
      }
    />
  );
}

// 견적서 작성 화면: 주소의 견적을 받아 온 뒤 폼을 채운다
export default function EstimateWritePage() {
  // 주소의 id. 숫자가 아니면 없는 견적으로 본다
  const id = Number(useParams<{ id: string }>().id);
  const validId = Number.isInteger(id) && id > 0;
  const { data, error, isPending, isFetchedAfterMount, refetch } = useAdminEstimate(
    validId ? id : null,
  );

  if (!validId || (error instanceof ApiError && error.status === 404)) {
    return <Notice message="찾는 견적이 없습니다." />;
  }
  if (error instanceof ApiError && error.status === 403) {
    return <Notice message="다른 담당자가 맡은 견적입니다. 내가 맡은 견적만 열 수 있습니다." />;
  }
  if (error) {
    return (
      <ErrorView message="견적을 불러오지 못했습니다." onRetry={() => refetch()} variant="admin" />
    );
  }
  // 폼은 처음 받은 값으로만 채워진다. 전에 받아 둔 값이 있어도 이번에 새로 받을 때까지 기다린다
  if (isPending || !isFetchedAfterMount) {
    return <StatusView message="불러오는 중…" />;
  }
  if (data.status === "REQUESTED") {
    return (
      <Notice
        message="아직 담당자가 없는 견적입니다. 견적 요청에서 요청서를 확인하고 [담당 배정]을 눌러 주세요."
        back={{ href: "/admin/estimate/request", label: "← 견적 요청" }}
      />
    );
  }
  return <EstimateWriteForm detail={data} />;
}
