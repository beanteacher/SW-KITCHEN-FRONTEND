import type { ArticleDto } from "@/entities/article";

interface BoardText {
  name: string;
  // 버튼·패널 제목에 쓰는 짧은 이름: "공지 작성", "FAQ 수정"
  shortName: string;
  titleLabel: string;
  bodyLabel: string;
}

export const ARTICLE_BOARD: Record<ArticleDto.Board, BoardText> = {
  notice: { name: "공지사항", shortName: "공지", titleLabel: "제목", bodyLabel: "본문" },
  faq: { name: "자주 묻는 질문", shortName: "FAQ", titleLabel: "질문", bodyLabel: "답변" },
};

// 주소 ?tab=faq&page=2. 처음은 공지사항이고 주소에 남기지 않는다
export function parseArticleParams(searchParams: URLSearchParams) {
  const board: ArticleDto.Board = searchParams.get("tab") === "faq" ? "faq" : "notice";
  const page = Number(searchParams.get("page"));
  return { board, page: Number.isInteger(page) && page > 1 ? page : 1 };
}

export function toArticleQuery({ board, page }: { board: ArticleDto.Board; page: number }) {
  const params = new URLSearchParams();
  if (board === "faq") params.set("tab", "faq");
  if (page > 1) params.set("page", String(page));
  return params.toString();
}
