import type { EstimateDto } from "@/entities/estimate";
import { normalizeRegion } from "@/shared/config";

export interface RequestListFilters {
  keyword: string;
  sido: string;
  sigungu: string;
  orderBy: EstimateDto.AdminOrderBy;
  page: number;
}

export const PAGE_SIZE = 20;

export const DEFAULT_ORDER = "CREATED_ASC";

const ORDERS: EstimateDto.AdminOrderBy[] = ["CREATED_ASC", "CREATED_DESC", "OPEN_DATE_ASC"];

const isOrder = (value: string | null): value is EstimateDto.AdminOrderBy =>
  ORDERS.some((order) => order === value);

// 주소를 손으로 고쳐 이상한 값이 들어오면 그 조건은 없는 것으로 본다
export function parseListFilters(searchParams: URLSearchParams): RequestListFilters {
  const order = searchParams.get("order");
  const page = Number(searchParams.get("page"));
  const region = normalizeRegion(searchParams.get("sido") ?? "", searchParams.get("sigungu") ?? "");
  return {
    keyword: searchParams.get("keyword")?.trim().slice(0, 20) ?? "",
    ...region,
    orderBy: isOrder(order) ? order : DEFAULT_ORDER,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

// 빈 값, 기본 정렬, 1페이지는 주소에서 뺀다
export function toListQuery(filters: RequestListFilters) {
  const params = new URLSearchParams();
  if (filters.keyword) params.set("keyword", filters.keyword);
  if (filters.sido) params.set("sido", filters.sido);
  if (filters.sido && filters.sigungu) params.set("sigungu", filters.sigungu);
  if (filters.orderBy !== DEFAULT_ORDER) params.set("order", filters.orderBy);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

export function toAdminSearchParams(filters: RequestListFilters): EstimateDto.AdminSearchParams {
  return {
    status: "REQUESTED",
    keyword: filters.keyword || undefined,
    regionSido: filters.sido || undefined,
    regionSigungu: (filters.sido && filters.sigungu) || undefined,
    orderBy: filters.orderBy,
    page: filters.page,
    size: PAGE_SIZE,
  };
}
