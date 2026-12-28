"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { type ArticleDto, useAdminArticles } from "@/entities/article";
import { cn, formatDateTime, formatNumber } from "@/shared/lib";
import { Pagination } from "@/shared/ui";
import {
  AdminButton,
  AdminEmptyRow,
  AdminPageHeader,
  AdminTabLink,
  AdminTable,
  AdminTd,
  AdminTh,
} from "@/shared/ui/admin";
import { ARTICLE_BOARD, parseArticleParams, toArticleQuery } from "../lib/articleBoard";
import ArticlePanel from "./ArticlePanel";

const BOARDS = ["notice", "faq"] as const;
const COLUMN_COUNT = 6;

// 공지사항·자주 묻는 질문 관리. 숨긴 글까지 최근 등록순으로 보이고 옆 패널에서 쓰고 고친다
export default function ArticleManager() {
  const router = useRouter();
  const pathname = usePathname();
  const { board, page } = parseArticleParams(useSearchParams());
  const { data, isPending, isError, refetch } = useAdminArticles(board, page);
  // "new" 는 새 글
  const [target, setTarget] = useState<number | "new" | null>(null);
  const { shortName, titleLabel } = ARTICLE_BOARD[board];

  const hrefOf = (next: { board: ArticleDto.Board; page: number }) => {
    const query = toArticleQuery(next);
    return query ? `${pathname}?${query}` : pathname;
  };

  const handleSaved = () => {
    // 새 글은 첫 줄에 들어가므로 1페이지로 간다
    if (target === "new" && page > 1) router.replace(hrefOf({ board, page: 1 }));
    setTarget(null);
  };

  const renderRows = () => {
    if (isError) {
      return (
        <AdminEmptyRow colSpan={COLUMN_COUNT}>
          목록을 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={() => refetch()}>
            다시 시도
          </AdminButton>
        </AdminEmptyRow>
      );
    }
    if (isPending) return <AdminEmptyRow colSpan={COLUMN_COUNT}>불러오는 중…</AdminEmptyRow>;
    if (data.content.length === 0)
      return <AdminEmptyRow colSpan={COLUMN_COUNT}>등록된 글이 없습니다.</AdminEmptyRow>;

    return data.content.map((row) => (
      <tr key={row.id}>
        <AdminTd className="h-11 tabular-nums">{row.id}</AdminTd>
        <AdminTd className="text-left">
          <button
            type="button"
            onClick={() => setTarget(row.id)}
            className="text-left text-[#1a56c4] wrap-anywhere hover:underline"
          >
            {row.title}
          </button>
        </AdminTd>
        <AdminTd className={cn("font-semibold", row.published ? "text-success" : "text-admin-sub")}>
          {row.published ? "공개" : "숨김"}
        </AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {row.publishedAt ? (
            formatDateTime(row.publishedAt)
          ) : (
            <span className="text-admin-muted">-</span>
          )}
        </AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {formatDateTime(row.createdAt)}
        </AdminTd>
        <AdminTd>
          <AdminButton
            variant="edit"
            size="xs"
            aria-label={`${row.title} 수정`}
            onClick={() => setTarget(row.id)}
          >
            수정
          </AdminButton>
        </AdminTd>
      </tr>
    ));
  };

  return (
    <>
      <AdminPageHeader title="공지·FAQ 관리" />
      <nav aria-label="게시판" className="mb-3.5 flex border-b border-admin-border">
        {BOARDS.map((item) => (
          <AdminTabLink key={item} href={hrefOf({ board: item, page: 1 })} active={item === board}>
            {ARTICLE_BOARD[item].name}
          </AdminTabLink>
        ))}
      </nav>
      <div className="mb-2 flex h-8 items-center justify-between text-[13px]">
        <b>{data && `총 ${formatNumber(data.totalElements)}건`}</b>
        <AdminButton onClick={() => setTarget("new")}>{shortName} 작성</AdminButton>
      </div>
      <AdminTable>
        <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
          <colgroup>
            <col className="w-20" />
            <col />
            <col className="w-[100px]" />
            <col className="w-[170px]" />
            <col className="w-[170px]" />
            <col className="w-[90px]" />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>번호</AdminTh>
              <AdminTh>{titleLabel}</AdminTh>
              <AdminTh>공개 상태</AdminTh>
              <AdminTh>게시 일시</AdminTh>
              <AdminTh>등록 일시</AdminTh>
              <AdminTh>관리</AdminTh>
            </tr>
          </thead>
          <tbody>{renderRows()}</tbody>
        </table>
      </AdminTable>
      {data && (
        <div className="mt-5">
          <Pagination
            page={page}
            totalPages={data.totalPages}
            size="sm"
            getHref={(next) => hrefOf({ board, page: next })}
          />
        </div>
      )}
      {target !== null && (
        <ArticlePanel
          board={board}
          id={target === "new" ? undefined : target}
          onClose={() => setTarget(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}
