"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { apiRequest, type PageResponse } from "@/shared/api";
import { CUSTOMER_CENTER } from "@/shared/config";
import { Pagination } from "@/shared/ui";

type Article =
  | { id: number; title: string; publishedAt: string }
  | { id: number; question: string; answer: string };

function NoticeBody({ id }: { id: number }) {
  const query = useQuery({
    queryKey: ["notice", id],
    queryFn: () => apiRequest<{ body: string }>("notice/" + id),
    retry: false,
  });
  if (query.isError)
    return (
      <button type="button" onClick={() => query.refetch()}>
        다시 시도
      </button>
    );
  return <p className="py-4 whitespace-pre-wrap">{query.data?.body ?? "불러오는 중"}</p>;
}

export default function PublicBoard({ kind }: { kind: "notice" | "faq" }) {
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const query = useQuery({
    queryKey: ["public-board", kind, page, keyword],
    queryFn: () =>
      apiRequest<PageResponse<Article>>(kind, {
        searchParams: { page, size: 10, ...(keyword ? { keyword } : {}) },
      }),
    retry: false,
  });
  const title = kind === "notice" ? "공지사항" : "자주 묻는 질문";
  return (
    <section className="max-w-[900px]">
      <h1 className="mb-5 text-[22px] font-bold">{title}</h1>
      {kind === "faq" && (
        <form
          className="mb-5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setKeyword(String(new FormData(e.currentTarget).get("keyword") ?? "").trim());
            setPage(1);
            setExpanded(null);
          }}
        >
          <input
            name="keyword"
            aria-label="질문 또는 답변 검색"
            maxLength={50}
            className="min-w-0 flex-1 rounded border border-line px-3"
          />
          <button className="rounded bg-black px-4 py-3 text-sm text-white" type="submit">
            검색
          </button>
        </form>
      )}
      <div className="border-t-2 border-black text-sm wrap-anywhere">
        {query.isPending ? (
          <p className="py-6">불러오는 중</p>
        ) : query.isError ? (
          <div className="py-6" role="status">
            목록을 불러오지 못했습니다.{" "}
            <button type="button" className="underline" onClick={() => query.refetch()}>
              다시 시도
            </button>
          </div>
        ) : (
          <>
            {query.data.content.length === 0 && (
              <p className="py-6">{keyword ? "검색 결과가 없습니다." : "등록된 글이 없습니다."}</p>
            )}
            {query.data.content.map((row) => (
              <div key={row.id} className="border-b border-line">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 py-4 text-left"
                  aria-expanded={expanded === row.id}
                  onClick={() => setExpanded(expanded === row.id ? null : row.id)}
                >
                  {"title" in row ? (
                    <>
                      {row.title}
                      <time className="shrink-0 text-[#666]">{row.publishedAt.slice(0, 10)}</time>
                    </>
                  ) : (
                    row.question
                  )}
                </button>
                {expanded === row.id &&
                  ("answer" in row ? (
                    <p className="py-4 whitespace-pre-wrap">{row.answer}</p>
                  ) : (
                    <NoticeBody id={row.id} />
                  ))}
              </div>
            ))}
            <Pagination
              page={page}
              totalPages={query.data.totalPages}
              onPageChange={(n) => {
                setPage(n);
                setExpanded(null);
              }}
            />
          </>
        )}
      </div>
      <p className="mt-8 bg-[#f7f7f7] p-5 text-sm">
        상담 전화{" "}
        <a className="ml-3 font-bold" href={"tel:" + CUSTOMER_CENTER.phone}>
          {CUSTOMER_CENTER.phone}
        </a>
      </p>
    </section>
  );
}
