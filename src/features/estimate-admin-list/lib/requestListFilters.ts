import type { EstimateDto } from "@/entities/estimate";
import { normalizeRegion } from "@/shared/config";

const REQUEST_TABS = ["requested", "assigned"] as const;
export type RequestTab = (typeof REQUEST_TABS)[number];

export interface RequestListFilters {
  tab: RequestTab;
  keyword: string;
  sido: string;
  sigungu: string;
  orderBy: EstimateDto.AdminOrderBy;
  page: number;
}

export const PAGE_SIZE = 20;

const TAB_STATUS: Record<RequestTab, EstimateDto.Status> = {
  requested: "REQUESTED",
  assigned: "ASSIGNED",
};

// 견적 요청은 오래 기다린 것부터, 담당자 배정은 오픈이 가까운 것부터
export const DEFAULT_ORDER: Record<RequestTab, EstimateDto.AdminOrderBy> = {
  requested: "CREATED_ASC",
  assigned: "OPEN_DATE_ASC",
};

const ORDERS: EstimateDto.AdminOrderBy[] = ["CREATED_ASC", "CREATED_DESC", "OPEN_DATE_ASC"];

const isOrder = (value: string | null): value is EstimateDto.AdminOrderBy =>
  ORDERS.some((order) => order === value);

// 주소를 손으로 고쳐 이상한 값이 들어오면 그 조건은 없는 것으로 본다
export function parseListFilters(searchParams: URLSearchParams): RequestListFilters {
  const tab = REQUEST_TABS.find((item) => item === searchParams.get("tab")) ?? REQUEST_TABS[0];
  const order = searchParams.get("order");
  const page = Number(searchParams.get("page"));
  const region = normalizeRegion(searchParams.get("sido") ?? "", searchParams.get("sigungu") ?? "");
  return {
    tab,
    keyword: searchParams.get("keyword")?.trim().slice(0, 20) ?? "",
    ...region,
    orderBy: isOrder(order) ? order : DEFAULT_ORDER[tab],
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

// 빈 값, 탭의 기본 정렬, 1페이지, 첫 탭은 주소에서 뺀다
export function toListQuery(filters: RequestListFilters) {
  const params = new URLSearchParams();
  if (filters.tab !== REQUEST_TABS[0]) params.set("tab", filters.tab);
  if (filters.keyword) params.set("keyword", filters.keyword);
  if (filters.sido) params.set("sido", filters.sido);
  if (filters.sido && filters.sigungu) params.set("sigungu", filters.sigungu);
  if (filters.orderBy !== DEFAULT_ORDER[filters.tab]) params.set("order", filters.orderBy);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

// 서버로 보내는 조건. 정렬은 늘 보낸다 (서버의 탭 기본 정렬과 화면 기본이 다를 수 있다)
export function toAdminSearchParams(filters: RequestListFilters): EstimateDto.AdminSearchParams {
  return {
    status: TAB_STATUS[filters.tab],
    keyword: filters.keyword || undefined,
    regionSido: filters.sido || undefined,
    regionSigungu: (filters.sido && filters.sigungu) || undefined,
    orderBy: filters.orderBy,
    page: filters.page,
    size: PAGE_SIZE,
  };
}
