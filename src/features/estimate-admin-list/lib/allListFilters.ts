import type { EstimateDto } from "@/entities/estimate";
import { normalizeRegion } from "@/shared/config";
import { PAGE_SIZE } from "./requestListFilters";

// 상태 체크 순서 (화면에 보이는 순서)
export const ALL_STATUSES: EstimateDto.Status[] = [
  "REQUESTED",
  "ASSIGNED",
  "QUOTED",
  "ORDERED",
  "CANCELED",
];

const ORDERS: EstimateDto.AdminOrderBy[] = ["CREATED_DESC", "CREATED_ASC", "OPEN_DATE_ASC"];
const DEFAULT_ORDER: EstimateDto.AdminOrderBy = "CREATED_DESC";
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export interface AllListFilters {
  keyword: string;
  sido: string;
  sigungu: string;
  // 늘 하나 이상. 다섯 개 모두면 거르지 않는다
  statuses: EstimateDto.Status[];
  staffId: number | null;
  from: string;
  to: string;
  orderBy: EstimateDto.AdminOrderBy;
  page: number;
}

const isAll = (statuses: EstimateDto.Status[]) => statuses.length === ALL_STATUSES.length;

// 주소를 손으로 고쳐 이상한 값이 들어오면 그 조건은 없는 것으로 본다
export function parseAllListFilters(searchParams: URLSearchParams): AllListFilters {
  const picked = (searchParams.get("status") ?? "").split(",");
  const statuses = ALL_STATUSES.filter((status) => picked.includes(status));
  const staffId = Number(searchParams.get("staff"));
  const order = searchParams.get("order");
  const page = Number(searchParams.get("page"));
  const date = (key: string) => {
    const value = searchParams.get(key) ?? "";
    return DATE.test(value) ? value : "";
  };
  return {
    keyword: searchParams.get("keyword")?.trim().slice(0, 20) ?? "",
    ...normalizeRegion(searchParams.get("sido") ?? "", searchParams.get("sigungu") ?? ""),
    statuses: statuses.length ? statuses : ALL_STATUSES,
    staffId: Number.isInteger(staffId) && staffId > 0 ? staffId : null,
    from: date("from"),
    to: date("to"),
    orderBy: ORDERS.find((item) => item === order) ?? DEFAULT_ORDER,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

// 빈 값, 상태 모두, 기본 정렬, 1페이지는 주소에서 뺀다
export function toAllListQuery(filters: AllListFilters) {
  const params = new URLSearchParams();
  if (filters.keyword) params.set("keyword", filters.keyword);
  if (filters.sido) params.set("sido", filters.sido);
  if (filters.sido && filters.sigungu) params.set("sigungu", filters.sigungu);
  if (!isAll(filters.statuses)) params.set("status", filters.statuses.join(","));
  if (filters.staffId) params.set("staff", String(filters.staffId));
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.orderBy !== DEFAULT_ORDER) params.set("order", filters.orderBy);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

// 서버로 보내는 조건. 빈 조건은 넣지 않는다
export function toAllSearchParams(filters: AllListFilters): EstimateDto.AllSearchParams {
  return {
    ...(!isAll(filters.statuses) && { status: filters.statuses }),
    ...(filters.staffId && { staffId: filters.staffId }),
    ...(filters.from && { from: filters.from }),
    ...(filters.to && { to: filters.to }),
    ...(filters.keyword && { keyword: filters.keyword }),
    ...(filters.sido && { regionSido: filters.sido }),
    ...(filters.sido && filters.sigungu && { regionSigungu: filters.sigungu }),
    orderBy: filters.orderBy,
    page: filters.page,
    size: PAGE_SIZE,
  };
}
