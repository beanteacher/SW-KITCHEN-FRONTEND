import { apiRequest, type PageResponse } from "@/shared/api";
import type { ArticleDto } from "../model/dto/articleDto";

export * as ArticleApi from "./articleApi";

const ADMIN_PAGE_SIZE = 20;

// 공개한 공지. 게시일 최신순
export const noticeList = ({ page, size }: ArticleDto.PageParams) =>
  apiRequest<PageResponse<ArticleDto.NoticeSummary>>("notice", { searchParams: { page, size } });

// 숨긴 글이면 404
export const notice = (id: number) => apiRequest<ArticleDto.Notice>(`notice/${id}`);

export const faqList = ({ page, size, keyword }: ArticleDto.FaqParams) =>
  apiRequest<PageResponse<ArticleDto.Faq>>("faq", {
    searchParams: { page, size, ...(keyword ? { keyword } : {}) },
  });

const toFaqBody = ({ title, body, published }: ArticleDto.SaveBody) => ({
  question: title,
  answer: body,
  published,
});

const fromFaqDetail = ({
  question,
  answer,
  ...rest
}: ArticleDto.AdminFaqDetail): ArticleDto.AdminDetail => ({
  ...rest,
  title: question,
  body: answer,
});

// 숨긴 글까지 최근 등록순
export const adminList = async (
  board: ArticleDto.Board,
  page: number,
): Promise<PageResponse<ArticleDto.AdminSummary>> => {
  const options = { searchParams: { page, size: ADMIN_PAGE_SIZE } };
  if (board === "notice") {
    return apiRequest<PageResponse<ArticleDto.AdminSummary>>("admin/notice", options);
  }
  const faqs = await apiRequest<PageResponse<ArticleDto.AdminFaqSummary>>("admin/faq", options);
  return {
    ...faqs,
    content: faqs.content.map(({ question, ...rest }) => ({ ...rest, title: question })),
  };
};

export const adminDetail = async (board: ArticleDto.Board, id: number) =>
  board === "notice"
    ? apiRequest<ArticleDto.AdminDetail>(`admin/notice/${id}`)
    : fromFaqDetail(await apiRequest<ArticleDto.AdminFaqDetail>(`admin/faq/${id}`));

export const create = async (board: ArticleDto.Board, body: ArticleDto.SaveBody) =>
  board === "notice"
    ? apiRequest<ArticleDto.AdminDetail>("admin/notice", { method: "post", json: body })
    : fromFaqDetail(
        await apiRequest<ArticleDto.AdminFaqDetail>("admin/faq", {
          method: "post",
          json: toFaqBody(body),
        }),
      );

// 두 직원이 함께 고치면 마지막에 저장한 내용이 남는다
export const update = async (board: ArticleDto.Board, id: number, body: ArticleDto.SaveBody) =>
  board === "notice"
    ? apiRequest<ArticleDto.AdminDetail>(`admin/notice/${id}`, { method: "put", json: body })
    : fromFaqDetail(
        await apiRequest<ArticleDto.AdminFaqDetail>(`admin/faq/${id}`, {
          method: "put",
          json: toFaqBody(body),
        }),
      );
