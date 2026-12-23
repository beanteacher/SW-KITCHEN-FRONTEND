"use client";

import { type FormEvent, useState } from "react";
import { useFaqs } from "@/entities/article";
import { cn } from "@/shared/lib";
import { storeButtonClass, storeFormInputClass } from "@/shared/ui";
import ArticleRow from "./ArticleRow";
import BoardFrame from "./BoardFrame";

const PAGE_SIZE = 10;

export default function FaqBoard() {
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isPending, isError, refetch } = useFaqs({ page, size: PAGE_SIZE, keyword });

  const goTo = (nextPage: number, nextKeyword = keyword) => {
    setPage(nextPage);
    setKeyword(nextKeyword);
    setOpenId(null);
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    goTo(1, String(new FormData(event.currentTarget).get("keyword") ?? "").trim());
  };

  return (
    <BoardFrame
      title="자주 묻는 질문"
      search={
        <form role="search" onSubmit={handleSearch} className="mb-4 flex gap-2">
          <input
            type="search"
            name="keyword"
            maxLength={50}
            aria-label="질문 또는 답변 검색"
            placeholder="질문 또는 답변 검색"
            // 검색어를 지우면 바로 전체 목록으로 돌아간다
            onChange={(event) => event.target.value === "" && keyword && goTo(1, "")}
            className={storeFormInputClass(false, "min-w-0 flex-1")}
          />
          <button type="submit" className={cn(storeButtonClass({ size: "sm" }), "shrink-0")}>
            검색
          </button>
        </form>
      }
      isPending={isPending}
      isError={isError}
      onRetry={() => refetch()}
      emptyMessage={
        data?.content.length === 0
          ? keyword
            ? "검색 결과가 없습니다."
            : "등록된 글이 없습니다."
          : undefined
      }
      page={page}
      totalPages={data?.totalPages ?? 0}
      onPageChange={goTo}
    >
      {data?.content.map((row) => (
        <ArticleRow
          key={row.id}
          title={row.question}
          open={openId === row.id}
          onToggle={() => setOpenId(openId === row.id ? null : row.id)}
        >
          {row.answer}
        </ArticleRow>
      ))}
    </BoardFrame>
  );
}
