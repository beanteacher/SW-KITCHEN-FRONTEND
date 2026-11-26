"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { EstimatePrintSheet, useMyEstimate } from "@/entities/estimate";
import { ApiError } from "@/shared/api";
import { useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, StatusView, storeButtonClass } from "@/shared/ui";

interface Props {
  id: number;
}

// 견적서 인쇄: 위 버튼 줄은 화면에만 보이고, 브라우저 인쇄로 종이·PDF 로 뽑는다
export default function EstimatePrint({ id }: Props) {
  const { data, error, isPending, refetch } = useMyEstimate(id);
  const redirecting = useRedirectWhenNotCustomer(error);

  if (error instanceof ApiError && error.status === 404) notFound();
  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="견적을 불러오지 못했습니다." onRetry={() => refetch()} />;
  // 견적서가 나오기 전이거나 취소한 견적은 뽑을 것이 없다
  if (!data.estimate || (data.status !== "QUOTED" && data.status !== "ORDERED")) notFound();

  return (
    <div className="min-h-screen bg-[#e9e9e9] py-4 print:bg-white print:p-0">
      {/* 인쇄 여백은 장 안에 두므로 종이 여백은 0 */}
      <style>{"@page { size: A4 portrait; margin: 0; }"}</style>
      <div className="mx-auto flex w-[210mm] justify-end gap-2 print:hidden">
        <Link
          href={`/support/estimate/${id}`}
          className={storeButtonClass({ variant: "line", size: "sm" })}
        >
          돌아가기
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className={storeButtonClass({ size: "sm" })}
        >
          인쇄 · PDF 저장
        </button>
      </div>
      <EstimatePrintSheet
        estimate={data.estimate}
        recipient={data.request.storeName ?? data.customerName}
        staffPhone={data.staffPhone}
      />
    </div>
  );
}
