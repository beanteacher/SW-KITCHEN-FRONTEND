"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useAdminEstimate } from "@/entities/estimate";
import { ApiError } from "@/shared/api";
import { ErrorView, StatusView } from "@/shared/ui";
import { adminButtonClass } from "@/shared/ui/admin";
import type { RenderProductPicker } from "../model/productPicker";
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

interface Props {
  // [제품에서 추가] 패널 안의 제품 목록. 화면을 조립하는 곳에서 넣는다
  renderProductPicker: RenderProductPicker;
}

// 견적서 작성 화면: 주소의 견적을 받아 온 뒤 폼을 채운다
export default function EstimateWritePage({ renderProductPicker }: Props) {
  // 주소의 id. 숫자가 아니면 없는 견적으로 본다
  const id = Number(useParams<{ id: string }>().id);
  const validId = Number.isInteger(id) && id > 0;
  const { data, error, isPending, isFetching, isFetchedAfterMount, refetch } = useAdminEstimate(
    validId ? id : null,
  );

  // 다른 담당자가 맡은 견적(403)은 이 사람이 볼 수 없는 화면이라 없는 견적과 같이 "페이지를 찾을 수 없습니다"를 보인다
  if (!validId || (error instanceof ApiError && (error.status === 404 || error.status === 403))) {
    notFound();
  }
  if (error) {
    return (
      <ErrorView message="견적을 불러오지 못했습니다." onRetry={() => refetch()} variant="admin" />
    );
  }
  // 폼은 처음 받은 값으로만 채워진다. 받아 둔 값이 있으면 화면을 연 뒤 첫 조회가 진행 중일 때만 기다린다
  if (isPending || (isFetching && !isFetchedAfterMount)) {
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
  return (
    <EstimateWriteForm
      // 완료·다시 불러오기로 견적서가 바뀌면 폼을 새 값으로 다시 채운다
      key={`${data.status}-${data.estimate?.revisedAt ?? data.estimate?.quotedAt ?? "new"}`}
      detail={data}
      renderProductPicker={renderProductPicker}
    />
  );
}
