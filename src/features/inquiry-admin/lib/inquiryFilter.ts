import type { InquiryDto } from "@/entities/inquiry";

const KINDS: readonly InquiryDto.Kind[] = ["GENERAL", "AS", "CUSTOM"];
const STATUSES: readonly InquiryDto.Status[] = ["WAITING", "ANSWERED"];

// 주소 ?kind=as&status=waiting&page=2. 이상한 값은 버린다
export function parseInquiryFilter(searchParams: URLSearchParams): InquiryDto.AdminSearchParams {
  const page = Number(searchParams.get("page"));
  return {
    kind: KINDS.find((kind) => kind.toLowerCase() === searchParams.get("kind")),
    status: STATUSES.find((status) => status.toLowerCase() === searchParams.get("status")),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

export function toInquiryQuery({ kind, status, page }: InquiryDto.AdminSearchParams) {
  const params = new URLSearchParams();
  if (kind) params.set("kind", kind.toLowerCase());
  if (status) params.set("status", status.toLowerCase());
  if (page > 1) params.set("page", String(page));
  return params.toString();
}
