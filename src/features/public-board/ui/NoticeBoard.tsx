"use client";

import { useState } from "react";
import { useNotice, useNotices } from "@/entities/article";
import ArticleRow from "./ArticleRow";
import BoardFrame from "./BoardFrame";

const PAGE_SIZE = 10;

export default function NoticeBoard() {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isPending, isError, refetch } = useNotices({ page, size: PAGE_SIZE });

  return (
    <BoardFrame
      title="공지사항"
      isPending={isPending}
      isError={isError}
      onRetry={() => refetch()}
      emptyMessage={data?.content.length === 0 ? "등록된 글이 없습니다." : undefined}
      page={page}
      totalPages={data?.totalPages ?? 0}
      onPageChange={(next) => {
        setPage(next);
        setOpenId(null);
      }}
    >
      {data?.content.map((row) => (
        <ArticleRow
          key={row.id}
          title={row.title}
          date={row.publishedAt}
          open={openId === row.id}
          onToggle={() => setOpenId(openId === row.id ? null : row.id)}
        >
          <NoticeBody id={row.id} />
        </ArticleRow>
      ))}
    </BoardFrame>
  );
}

// 본문은 펼칠 때 읽는다
function NoticeBody({ id }: { id: number }) {
  const { data, isError, refetch } = useNotice(id);
  if (isError) {
    return (
      <button type="button" onClick={() => refetch()} className="underline underline-offset-3">
        다시 시도
      </button>
    );
  }
  return data ? data.body : "불러오는 중";
}
