"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  INQUIRY_KIND_LABEL,
  type InquiryDto,
  InquiryStatusBadge,
  useMyInquiries,
} from "@/entities/inquiry";
import { CUSTOMER_CENTER } from "@/shared/config";
import { cn, formatStoreDate, useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, Pagination, StatusView, storeButtonClass, StoreDateTime } from "@/shared/ui";
import { INQUIRY_BOARD } from "../config/inquiryBoard";

const PAGE_SIZE = 20;

interface Props {
  board: InquiryDto.Board;
}

// 고객센터 > 1:1 문의·주문제작 문의. 내 문의를 최신 등록순으로
export default function InquiryList({ board }: Props) {
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const { data, error, isPending, refetch } = useMyInquiries({ board, page, size: PAGE_SIZE });
  const redirecting = useRedirectWhenNotCustomer(error);
  const { name, path } = INQUIRY_BOARD[board];
  const custom = board === "CUSTOM";

  const renderBody = () => {
    if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
    if (error)
      return <ErrorView message="문의 내역을 불러오지 못했습니다." onRetry={() => refetch()} />;
    if (data.content.length === 0) {
      return (
        <p className="border-t-2 border-b border-t-black border-b-[#ebebeb] py-15 text-center text-[#666]">
          등록한 문의가 없습니다.
        </p>
      );
    }

    return (
      <>
        <table className="w-full table-fixed border-t-2 border-t-black text-sm tabular-nums">
          <thead>
            <tr className="h-11 border-b border-[#ebebeb] text-[13px] text-[#666]">
              {!custom && <th className="w-[110px] font-medium max-md:hidden">종류</th>}
              <th className="px-3 text-left font-medium max-md:pr-2 max-md:pl-1">제목</th>
              <th className="w-[180px] font-medium max-md:hidden">등록일</th>
              <th className="w-[140px] font-medium max-md:w-[92px]">상태</th>
            </tr>
          </thead>
          <tbody>
            {data.content.map((row) => (
              <Row key={row.id} row={row} showKind={!custom} href={`${path}/${row.id}`} />
            ))}
          </tbody>
        </table>
        <div className="mt-8 flex justify-center">
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            getHref={(number) => `${path}?page=${number}`}
          />
        </div>
      </>
    );
  };

  return (
    <div>
      <div
        className={cn(
          "mb-3 flex min-h-10 items-center justify-between gap-4",
          custom && "max-sm:flex-wrap",
        )}
      >
        <h1 className="text-[22px] leading-[1.4] font-bold">{name}</h1>
        <div className={cn("flex shrink-0 gap-2", custom && "max-sm:w-full max-sm:*:flex-1")}>
          {custom && (
            <Link
              href="/support/estimate/new"
              className={storeButtonClass({ variant: "line", size: "sm" })}
            >
              견적 요청
            </Link>
          )}
          <Link href={`${path}/new`} className={storeButtonClass({ size: "sm" })}>
            글쓰기
          </Link>
        </div>
      </div>
      {custom && (
        <p className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-[4px] bg-[#f7f7f7] px-5 py-4 text-sm max-md:px-4 max-md:py-3.5">
          <span className="text-[#555]">주문제작 상담</span>
          <a href={`tel:${CUSTOMER_CENTER.phone}`} className="text-lg font-bold tabular-nums">
            {CUSTOMER_CENTER.phone}
          </a>
          <small className="text-[13px] text-[#6b6b6b]">{CUSTOMER_CENTER.hours}</small>
        </p>
      )}
      {renderBody()}
    </div>
  );
}

interface RowProps {
  row: InquiryDto.Summary;
  showKind: boolean;
  href: string;
}

// 줄 전체를 누르면 상세. 키보드로는 제목 링크로 들어간다
function Row({ row, showKind, href }: RowProps) {
  const router = useRouter();
  const kind = INQUIRY_KIND_LABEL[row.kind];
  return (
    <tr
      onClick={() => router.push(href)}
      className="h-16 cursor-pointer border-b border-[#ebebeb] text-center hover:bg-[#fafafa]"
    >
      {showKind && <td className="max-md:hidden">{kind}</td>}
      <td className="px-3 text-left max-md:pr-2 max-md:pl-1">
        <Link
          href={href}
          onClick={(event) => event.stopPropagation()}
          className="block truncate font-semibold"
        >
          {row.title}
        </Link>
        <small className="mt-0.5 hidden text-xs text-[#6b6b6b] max-md:block">
          {showKind && `${kind} · `}
          {formatStoreDate(row.createdAt)}
        </small>
      </td>
      <td className="max-md:hidden">
        <StoreDateTime value={row.createdAt} />
      </td>
      <td>
        <InquiryStatusBadge status={row.status} />
      </td>
    </tr>
  );
}
