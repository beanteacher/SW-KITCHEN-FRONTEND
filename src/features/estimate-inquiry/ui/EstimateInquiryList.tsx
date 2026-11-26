"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BUSINESS_TYPE_LABEL,
  type EstimateDto,
  EstimateStatusBadge,
  EstimateStatusDots,
  formatRegion,
  useMyEstimates,
} from "@/entities/estimate";
import { formatStoreDate, formatStoreTime, useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, Pagination, StatusView, storeButtonClass } from "@/shared/ui";

const PAGE_SIZE = 20;

// 고객센터 > 견적 문의. 내 견적을 최신 요청순으로. 줄을 누르면 상세
export default function EstimateInquiryList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const { data, error, isPending, refetch } = useMyEstimates({ page, size: PAGE_SIZE });
  const redirecting = useRedirectWhenNotCustomer(error);

  const renderBody = () => {
    if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
    if (error)
      return <ErrorView message="견적 문의를 불러오지 못했습니다." onRetry={() => refetch()} />;
    if (data.content.length === 0) {
      return (
        <p className="border-t-2 border-b border-t-black border-b-[#ebebeb] py-15 text-center text-[#8a8a8a]">
          요청한 견적이 없습니다.
        </p>
      );
    }

    return (
      <>
        <table className="w-full border-t-2 border-t-black text-sm tabular-nums">
          <thead>
            <tr className="h-11 border-b border-[#ebebeb] text-[13px] text-[#666]">
              <th className="pl-3 text-left font-medium">가게</th>
              <th className="w-[180px] font-medium max-xl:w-[120px] max-md:w-24">요청 일시</th>
              <th className="w-[180px] font-medium max-xl:w-[120px] max-md:hidden">
                견적 수정 일시
              </th>
              <th className="w-[130px] font-medium max-xl:w-[100px] max-md:hidden">업종</th>
              <th className="w-[130px] font-medium max-xl:hidden">진행</th>
              <th className="w-[140px] font-medium max-xl:w-[110px] max-md:w-24">상태</th>
            </tr>
          </thead>
          <tbody>
            {data.content.map((row) => (
              <Row
                key={row.id}
                row={row}
                onOpen={() => router.push(`/support/estimate/${row.id}`)}
              />
            ))}
          </tbody>
        </table>
        <div className="mt-8 flex justify-center">
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            getHref={(number) => `/support/estimate?page=${number}`}
          />
        </div>
      </>
    );
  };

  return (
    <div>
      <div className="mb-3 flex items-end justify-between gap-4 max-md:items-start">
        <div>
          <h1 className="mb-1.5 text-[22px] leading-[normal] font-bold">견적 문의</h1>
          <p className="text-sm leading-[1.6] text-[#666]">
            매장 정보를 보내 주시면 담당자가 현장을 확인하고 견적서를 보내 드립니다.
          </p>
        </div>
        <Link
          href="/support/estimate/new"
          className={`${storeButtonClass({ size: "sm" })} shrink-0`}
        >
          견적 요청
        </Link>
      </div>
      {renderBody()}
    </div>
  );
}

interface RowProps {
  row: EstimateDto.Summary;
  onOpen: () => void;
}

// 줄 전체를 누르면 상세. 키보드로는 가게 이름 링크로 들어간다
function Row({ row, onOpen }: RowProps) {
  return (
    <tr
      onClick={onOpen}
      className="h-16 cursor-pointer border-b border-[#ebebeb] text-center hover:bg-[#fafafa]"
    >
      <td className="pl-3 text-left">
        <Link
          href={`/support/estimate/${row.id}`}
          onClick={(event) => event.stopPropagation()}
          className="block leading-[normal]"
        >
          {row.storeName ? (
            <b className="block font-semibold">{row.storeName}</b>
          ) : (
            <b className="block font-medium text-[#8a8a8a]">상호 미정</b>
          )}
          <small className="text-xs text-[#8a8a8a]">
            {formatRegion(row.regionSido, row.regionSigungu)}
          </small>
        </Link>
      </td>
      <td>
        <DateTime value={row.createdAt} />
      </td>
      <td className="max-md:hidden">{row.revisedAt && <DateTime value={row.revisedAt} />}</td>
      <td className="max-md:hidden">{BUSINESS_TYPE_LABEL[row.businessType]}</td>
      <td className="max-xl:hidden">
        <EstimateStatusDots status={row.status} />
      </td>
      <td>
        <EstimateStatusBadge status={row.status} />
      </td>
    </tr>
  );
}

// 고객 화면 일시: 위 날짜, 아래 작은 회색 시각
function DateTime({ value }: { value: string }) {
  return (
    <span className="inline-flex flex-col leading-[1.35]">
      <b className="font-medium text-[#222]">{formatStoreDate(value)}</b>
      <small className="text-xs text-[#9a9a9a]">{formatStoreTime(value)}</small>
    </span>
  );
}
