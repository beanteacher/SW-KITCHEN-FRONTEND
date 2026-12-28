"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  INQUIRY_KIND_LABEL,
  type InquiryDto,
  InquiryStatusBadge,
  useMyInquiry,
} from "@/entities/inquiry";
import { ApiError } from "@/shared/api";
import { formatStoreDate, formatStoreTime, useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, StatusView, storeButtonClass } from "@/shared/ui";
import { boardOfKind, INQUIRY_BOARD } from "../config/inquiryBoard";

interface Props {
  id: number;
  board: InquiryDto.Board;
}

const TEXT_CLASS = "text-[15px] leading-[1.7] whitespace-pre-wrap text-[#222] wrap-anywhere";

const dateTime = (value: string) => `${formatStoreDate(value)} ${formatStoreTime(value)}`;

// 문의 상세: 고객이 쓴 글 아래에 답변을 댓글 한 건처럼 둔다. 글은 일반 글자로 보여 준다
export default function InquiryDetail({ id, board }: Props) {
  const { data, error, isPending, refetch } = useMyInquiry(id);
  const redirecting = useRedirectWhenNotCustomer(error);

  if (error instanceof ApiError && error.status === 404) notFound();
  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="문의를 불러오지 못했습니다." onRetry={() => refetch()} />;
  // 다른 게시판 글의 번호로 들어왔다
  if (boardOfKind(data.kind) !== board) notFound();

  return (
    <div className="max-w-[900px]">
      <article>
        <header className="flex items-start justify-between gap-4 border-b-2 border-b-black pb-4">
          <div className="min-w-0">
            <h1 className="text-[22px] leading-[1.4] font-bold text-balance break-keep wrap-anywhere">
              {data.title}
            </h1>
            <p className="mt-1.5 text-[13px] text-[#6b6b6b] tabular-nums">
              {board === "PERSONAL" && `${INQUIRY_KIND_LABEL[data.kind]} · `}
              {dateTime(data.createdAt)}
            </p>
          </div>
          <span className="mt-1 shrink-0">
            <InquiryStatusBadge status={data.status} />
          </span>
        </header>

        <section aria-labelledby="question-title" className="pt-6 pb-8">
          <h2 id="question-title" className="mb-3 text-base leading-normal font-bold">
            문의 내용
          </h2>
          <p className={TEXT_CLASS}>{data.body}</p>
        </section>

        <section aria-labelledby="answer-title" className="border-y border-[#ddd] pt-[22px] pb-6">
          <h2 id="answer-title" className="mb-3 text-base leading-normal font-bold">
            답변
          </h2>
          <div className="relative pl-6 md:pl-[30px]">
            {/* 문의에 딸린 글임을 보이는 꺾인 선 */}
            <span
              aria-hidden
              className="absolute top-0.5 left-1 size-[11px] rounded-bl-[3px] border-b-[1.5px] border-l-[1.5px] border-[#777]"
            />
            {data.status === "ANSWERED" ? (
              <>
                <p className="mb-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[15px]">
                  성원종합주방 고객센터
                  {data.answeredAt && (
                    <small className="text-[13px] text-[#6b6b6b] tabular-nums">
                      {dateTime(data.answeredAt)}
                    </small>
                  )}
                </p>
                <p className={TEXT_CLASS}>{data.answer}</p>
              </>
            ) : (
              <p className="text-sm text-[#555]">답변을 준비하고 있습니다.</p>
            )}
          </div>
        </section>
      </article>

      <div className="mt-7">
        <Link
          href={INQUIRY_BOARD[board].path}
          className={storeButtonClass({ variant: "line", size: "sm" })}
        >
          목록으로
        </Link>
      </div>
    </div>
  );
}
