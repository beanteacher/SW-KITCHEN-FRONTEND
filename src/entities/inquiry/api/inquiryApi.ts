import { apiRequest, type PageResponse } from "@/shared/api";
import type { InquiryDto } from "../model/dto/inquiryDto";

export * as InquiryApi from "./inquiryApi";

const ADMIN_PAGE_SIZE = 20;

// 내 문의. 최신 등록순
export const myList = ({ board, page, size }: InquiryDto.PageParams) =>
  apiRequest<PageResponse<InquiryDto.Summary>>("inquiry", { searchParams: { board, page, size } });

// 다른 고객의 문의면 404
export const myDetail = (id: number) => apiRequest<InquiryDto.Detail>(`inquiry/${id}`);

export const create = (body: InquiryDto.CreateBody) =>
  apiRequest<InquiryDto.Detail>("inquiry", { method: "post", json: body });

// 두 게시판을 합친 목록. 최신순, 답변 대기만 볼 때는 오래된 순. 빈 조건은 보내지 않는다
export const adminList = ({ kind, status, page }: InquiryDto.AdminSearchParams) =>
  apiRequest<PageResponse<InquiryDto.AdminSummary>>("admin/inquiry", {
    searchParams: {
      page,
      size: ADMIN_PAGE_SIZE,
      ...(kind ? { kind } : {}),
      ...(status ? { status } : {}),
    },
  });

export const adminDetail = (id: number) =>
  apiRequest<InquiryDto.AdminDetail>(`admin/inquiry/${id}`);

// 조건과 상관없는 전체 답변 대기 수 (왼쪽 메뉴 빨간 동그라미)
export const waitingCount = () => apiRequest<InquiryDto.Count>("admin/inquiry/waiting-count");

// 다른 직원이 먼저 답했으면 409 INQUIRY_ALREADY_ANSWERED
export const answer = (id: number, text: string) =>
  apiRequest<InquiryDto.AdminDetail>(`admin/inquiry/${id}/answer`, {
    method: "post",
    json: { answer: text },
  });

// 관리자만. 최근 탈퇴순
export const disputeList = (page: number) =>
  apiRequest<PageResponse<InquiryDto.DisputeSummary>>("admin/dispute-record", {
    searchParams: { page, size: ADMIN_PAGE_SIZE },
  });

export const disputeDetail = (id: number) =>
  apiRequest<InquiryDto.DisputeDetail>(`admin/dispute-record/${id}`);
