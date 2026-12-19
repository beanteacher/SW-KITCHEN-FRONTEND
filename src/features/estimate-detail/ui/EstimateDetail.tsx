"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { type ReactNode, useState } from "react";
import {
  BUSINESS_TYPE_LABEL,
  CustomerRequestView,
  type EstimateDto,
  EstimateSheet,
  formatRegion,
  STATUS_COLOR,
  STORE_STATE_LABEL,
  useMyEstimate,
} from "@/entities/estimate";
import { ApiError } from "@/shared/api";
import { formatStoreDate, formatStoreTime, useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, StatusView, StepProgress, storeButtonClass } from "@/shared/ui";
import CancelDialog from "./CancelDialog";

interface Props {
  id: number;
}

// 고객 견적 상세: 진행 단계, 견적서(견적 완료 뒤), 요청서, 상태별 버튼
export default function EstimateDetail({ id }: Props) {
  const { data, error, isPending, refetch } = useMyEstimate(id);
  const redirecting = useRedirectWhenNotCustomer(error);
  const [cancelOpen, setCancelOpen] = useState(false);

  if (error instanceof ApiError && error.status === 404) notFound();
  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="견적을 불러오지 못했습니다." onRetry={() => refetch()} />;

  const { request: sheet, estimate, status } = data;
  const name = sheet.storeName ?? "상호 미정";
  const hasEstimate = estimate !== null && (status === "QUOTED" || status === "ORDERED");
  const holdsStock =
    estimate?.items.some((item) => item.itemType === "STOCK" || item.itemType === "USED") ?? false;
  // 견적 완료 뒤에는 고객이 취소할 수 없다 (서버도 막는다)
  const cancelable = status === "REQUESTED" || status === "ASSIGNED";

  return (
    <div className="max-w-[900px]">
      <div className="mb-5">
        <h1
          className={
            sheet.storeName
              ? "mb-1 text-[22px] leading-[normal] font-bold"
              : "mb-1 text-[22px] leading-[normal] font-bold text-[#8a8a8a]"
          }
        >
          {name}
        </h1>
        <p className="text-[13px] text-[#8a8a8a]">
          {formatRegion(sheet.regionSido, sheet.regionSigungu)} ·{" "}
          {BUSINESS_TYPE_LABEL[sheet.businessType]} · {STORE_STATE_LABEL[sheet.storeState]}
        </p>
      </div>
      <div className="mt-1 mb-9 rounded-md border border-[#ebebeb] px-4 pt-6 pb-5">
        <Progress detail={data} />
      </div>

      <section>
        <SectionTitle>견적서</SectionTitle>
        {hasEstimate ? (
          <EstimateSheet
            estimate={estimate}
            recipient={sheet.storeName ?? data.customerName}
            staffPhone={data.staffPhone}
          />
        ) : (
          <Waiting detail={data} />
        )}
      </section>

      {hasEstimate ? (
        <details className="mt-8 border-t border-[#ebebeb]">
          <summary className="cursor-pointer px-1 py-4 text-base font-bold">요청서 보기</summary>
          <CustomerRequestView estimateId={id} sheet={sheet} />
        </details>
      ) : (
        <section className="mt-11">
          <SectionTitle>요청서</SectionTitle>
          <CustomerRequestView estimateId={id} sheet={sheet} />
        </section>
      )}

      <div className="mt-7 flex flex-wrap justify-end gap-2">
        <Link
          href="/support/estimate"
          className={`${storeButtonClass({ variant: "line", size: "action" })} mr-auto`}
        >
          목록으로
        </Link>
        {status === "REQUESTED" && (
          <Link
            href={`/support/estimate/${id}/edit`}
            className={storeButtonClass({ variant: "line", size: "action" })}
          >
            요청서 수정
          </Link>
        )}
        {hasEstimate && (
          <Link
            href={`/support/estimate/${id}/print`}
            className={storeButtonClass({ variant: "print", size: "action" })}
          >
            <PrinterIcon />
            인쇄
          </Link>
        )}
        {cancelable && (
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            className={storeButtonClass({ variant: "dangerLine", size: "action" })}
          >
            견적 취소
          </button>
        )}
        {/* 입금 대기·결제 완료 주문이 있으면 [주문 보기], 견적 완료이고 주문이 없으면 [결제하기] */}
        {data.orderId !== null ? (
          <Link
            href={`/my/order/${data.orderId}`}
            className={storeButtonClass({
              variant: status === "QUOTED" ? "solid" : "line",
              size: "action",
            })}
          >
            주문 보기
          </Link>
        ) : (
          status === "QUOTED" && (
            <Link
              href={`/order/checkout?estimate=${id}`}
              className={storeButtonClass({ size: "action" })}
            >
              결제하기
            </Link>
          )
        )}
      </div>

      <CancelDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        estimateId={id}
        name={name}
        holdsStock={holdsStock}
      />
    </div>
  );
}

const STEP_NAMES = ["견적 요청", "담당자 배정", "견적 완료", "주문 완료"];
const STEP_STATUS: EstimateDto.Status[] = ["REQUESTED", "ASSIGNED", "QUOTED", "ORDERED"];

// 단계마다 들어간 일시. 취소면 마지막으로 닿은 단계까지 흐리게 두고 아래에 취소 일시
function Progress({ detail }: { detail: EstimateDto.Detail }) {
  const times = [detail.createdAt, detail.assignedAt, detail.estimate?.quotedAt ?? null, null];
  const steps = STEP_NAMES.map((name, index) => ({ name, at: times[index] }));

  if (detail.status === "CANCELED") {
    const reached = times.findLastIndex((time) => time !== null);
    const canceledAt = detail.canceledAt;
    const note = canceledAt
      ? `${formatStoreDate(canceledAt)} ${formatStoreTime(canceledAt)} 에 취소한 견적입니다.`
      : "취소한 견적입니다.";
    return (
      <StepProgress
        steps={steps}
        current={reached}
        color={STATUS_COLOR.CANCELED}
        stoppedNote={note}
      />
    );
  }
  return (
    <StepProgress
      steps={steps}
      current={STEP_STATUS.indexOf(detail.status)}
      color={STATUS_COLOR[detail.status]}
    />
  );
}

// 견적서가 나오기 전 (작성 중인 내용은 보여주지 않는다)
function Waiting({ detail }: { detail: EstimateDto.Detail }) {
  const [title, body] =
    detail.status === "REQUESTED"
      ? [
          "담당자 배정을 기다리고 있습니다",
          "담당자가 배정되면 회원 정보의 연락처로 연락드립니다. 배정 전까지 요청서를 수정할 수 있습니다.",
        ]
      : detail.status === "ASSIGNED"
        ? [
            "담당자가 견적서를 작성하고 있습니다",
            `담당 ${detail.staffName ?? ""} · 현장 확인 후 견적서를 보내 드립니다.`,
          ]
        : ["취소한 견적입니다", "다시 필요하면 견적 문의에서 새로 요청해 주세요."];

  return (
    <p className="border-t-2 border-b border-t-black border-b-[#ebebeb] px-4 py-10 text-center text-sm leading-[1.7] text-[#666]">
      <b className="mb-1 block text-base text-black">{title}</b>
      {body}
    </p>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-lg font-bold">{children}</h2>;
}

function PrinterIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden
    >
      <path d="M4.5 6V2h7v4M4.5 11.5h-2V6h11v5.5h-2" />
      <path d="M4.5 9.5h7V14h-7Z" />
    </svg>
  );
}
