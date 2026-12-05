"use client";

import { notFound, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMyEstimate } from "@/entities/estimate";
import { EstimateRequestForm, EstimateRequestSchema } from "@/features/estimate-request";
import { useMyInfo } from "@/features/my-page";
import { ApiError } from "@/shared/api";
import { useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, StatusView } from "@/shared/ui";

// 견적 요청: 회원 정보(이름·휴대폰)를 연락처 줄에 보여 준다. 로그인 안 했으면 로그인 화면으로 갔다 돌아온다
export function EstimateRequestPage() {
  const { data: me, error, isPending, refetch } = useMyInfo();
  const redirecting = useRedirectWhenNotCustomer(error);

  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="정보를 불러오지 못했습니다." onRetry={() => refetch()} />;
  return (
    <EstimateRequestForm
      mode={{ kind: "create" }}
      customerName={me.name ?? ""}
      customerPhone={me.phone ?? null}
    />
  );
}

// 요청서 수정: 견적 요청 상태가 아니면 상세로 돌려보낸다 (그 사이 담당자가 맡았을 수 있다)
export function EstimateEditPage({ id }: { id: number }) {
  const router = useRouter();
  const me = useMyInfo();
  const estimate = useMyEstimate(id);
  const redirecting = useRedirectWhenNotCustomer(me.error ?? estimate.error);
  const notEditable = estimate.data && estimate.data.status !== "REQUESTED";

  useEffect(() => {
    if (notEditable) router.replace(`/support/estimate/${id}`);
  }, [notEditable, router, id]);

  if (estimate.error instanceof ApiError && estimate.error.status === 404) notFound();
  if (me.isPending || estimate.isPending || redirecting || notEditable)
    return <StatusView message="불러오는 중…" />;
  if (me.error || estimate.error)
    return (
      <ErrorView
        message="요청서를 불러오지 못했습니다."
        onRetry={() => (me.refetch(), estimate.refetch())}
      />
    );

  const { request, version } = estimate.data;
  const initial = EstimateRequestSchema.fromSheet(
    request,
    request.files.map(({ key, originalName, sizeBytes }) => ({ key, originalName, sizeBytes })),
  );
  return (
    <EstimateRequestForm
      mode={{ kind: "edit", id, version, initial }}
      customerName={me.data.name ?? ""}
      customerPhone={me.data.phone ?? null}
    />
  );
}
