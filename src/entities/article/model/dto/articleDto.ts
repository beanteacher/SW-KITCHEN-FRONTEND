export * as ArticleDto from "./articleDto";

// 공지사항·자주 묻는 질문
export type Board = "notice" | "faq";

export interface PageParams {
  page: number;
  size: number;
}

export interface FaqParams extends PageParams {
  keyword: string;
}

export interface NoticeSummary {
  id: number;
  title: string;
  publishedAt: string;
}

export interface Notice extends NoticeSummary {
  body: string;
}

// 답변까지 목록에 온다
export interface Faq {
  id: number;
  question: string;
  answer: string;
}

// 관리 화면은 두 게시판이 같은 모양이라 FAQ 의 질문·답변도 title·body 로 다룬다
export interface AdminSummary {
  id: number;
  title: string;
  published: boolean;
  // 숨긴 글은 비어 있다
  publishedAt: string | null;
  createdAt: string;
}

export interface SaveBody {
  title: string;
  body: string;
  published: boolean;
}

export interface AdminDetail extends AdminSummary {
  body: string;
}

// FAQ 관리 API 의 칸 이름
export type AdminFaqSummary = Omit<AdminSummary, "title"> & { question: string };
export type AdminFaqDetail = AdminFaqSummary & { answer: string };
