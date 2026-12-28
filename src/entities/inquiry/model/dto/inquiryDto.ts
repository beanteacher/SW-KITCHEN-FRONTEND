export * as InquiryDto from "./inquiryDto";

export type Kind = "GENERAL" | "AS" | "CUSTOM";
// PERSONAL 은 1:1 문의(일반·A/S), CUSTOM 은 주문제작 문의
export type Board = "PERSONAL" | "CUSTOM";
export type Status = "WAITING" | "ANSWERED";

export interface PageParams {
  board: Board;
  page: number;
  size: number;
}

export interface Summary {
  id: number;
  kind: Kind;
  title: string;
  status: Status;
  createdAt: string;
}

export interface Detail extends Summary {
  body: string;
  answer: string | null;
  answeredAt: string | null;
}

export interface CreateBody {
  kind: Kind;
  title: string;
  body: string;
}

export interface AdminSearchParams {
  kind?: Kind;
  status?: Status;
  page: number;
}

export interface AdminSummary extends Summary {
  customerName: string;
}

export interface AdminDetail extends Detail {
  customerName: string;
  answeredByName: string | null;
}

export interface Count {
  count: number;
}

// 탈퇴한 고객의 글 중 3년 보관하는 것
export interface DisputeSummary {
  id: number;
  kind: Kind;
  title: string;
  customerName: string;
  inquiredAt: string;
  answeredAt: string | null;
  expiresAt: string;
}

export interface DisputeDetail extends DisputeSummary {
  phone: string;
  body: string;
  answer: string | null;
  answeredByName: string | null;
  withdrawnAt: string;
}
