import type { ReactNode } from "react";
import { CUSTOMER_CENTER } from "@/shared/config";
import { Pagination } from "@/shared/ui";

interface Props {
  title: string;
  // 제목 아래 검색 칸
  search?: ReactNode;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  // 글이 없을 때 문구. 글이 있으면 비운다
  emptyMessage?: string;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  children: ReactNode;
}

// 공지사항·자주 묻는 질문의 틀. 목록을 못 불러와도 상담 전화는 남긴다
export default function BoardFrame({
  title,
  search,
  isPending,
  isError,
  onRetry,
  emptyMessage,
  page,
  totalPages,
  onPageChange,
  children,
}: Props) {
  const renderBody = () => {
    if (isPending) return <p className="py-6">불러오는 중</p>;
    if (isError) {
      return (
        <p className="py-6">
          목록을 불러오지 못했습니다.{" "}
          <button type="button" onClick={onRetry} className="underline underline-offset-3">
            다시 시도
          </button>
        </p>
      );
    }
    if (emptyMessage) return <p className="py-6">{emptyMessage}</p>;
    return null;
  };
  const status = renderBody();

  return (
    <div className="text-sm">
      <h1 className="mb-3 flex min-h-10 items-center text-[22px] leading-[1.4] font-bold">
        {title}
      </h1>
      {search}
      <div role="status">{status}</div>
      {!status && (
        <>
          {children}
          <div className="mt-8">
            <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
          </div>
        </>
      )}
      <p className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[4px] bg-[#f7f7f7] p-5">
        상담 전화
        <a href={`tel:${CUSTOMER_CENTER.phone}`} className="text-[15px] font-bold tabular-nums">
          {CUSTOMER_CENTER.phone}
        </a>
      </p>
    </div>
  );
}
