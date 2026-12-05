import type { EstimateDto } from "@/entities/estimate";
import { normalizeRegion } from "@/shared/config";

// 견적 요청 화면과 견적서 화면의 탭. 탭마다 서버에 보내는 상태가 하나다
export type RequestTab = "requested" | "assigned";
export type QuotedTab = "quoted" | "ordered" | "canceled";
export type ListTab = RequestTab | QuotedTab;

// 화면마다 쓰는 탭. 첫 탭은 주소에 남기지 않는다
export const REQUEST_TABS: readonly ListTab[] = ["requested", "assigned"];
export const QUOTED_TABS: readonly ListTab[] = ["quoted", "ordered", "canceled"];

export interface RequestListFilters {
  tab: ListTab;
  keyword: string;
  sido: string;
  sigungu: string;
  orderBy: EstimateDto.AdminOrderBy;
  page: number;
}

export const PAGE_SIZE = 20;

const TAB_STATUS: Record<ListTab, EstimateDto.Status> = {
  requested: "REQUESTED",
  assigned: "ASSIGNED",
  quoted: "QUOTED",
  ordered: "ORDERED",
  canceled: "CANCELED",
};

// 견적 요청은 오래 기다린 것부터, 담당자 배정은 오픈이 가까운 것부터, 견적서는 최근 견적부터
export const DEFAULT_ORDER: Record<ListTab, EstimateDto.AdminOrderBy> = {
  requested: "CREATED_ASC",
  assigned: "OPEN_DATE_ASC",
  quoted: "QUOTED_DESC",
  ordered: "QUOTED_DESC",
  canceled: "QUOTED_DESC",
};

const ORDERS: EstimateDto.AdminOrderBy[] = [
  "CREATED_ASC",
  "CREATED_DESC",
  "OPEN_DATE_ASC",
  "QUOTED_DESC",
  "QUOTED_ASC",
];

const isOrder = (value: string | null): value is EstimateDto.AdminOrderBy =>
  ORDERS.some((order) => order === value);

// 주소를 손으로 고쳐 이상한 값이 들어오면 그 조건은 없는 것으로 본다
export function parseListFilters(
  searchParams: URLSearchParams,
  tabs: readonly ListTab[],
): RequestListFilters {
  const tab = tabs.find((item) => item === searchParams.get("tab")) ?? tabs[0];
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
export function toListQuery(filters: RequestListFilters, tabs: readonly ListTab[]) {
  const params = new URLSearchParams();
  if (filters.tab !== tabs[0]) params.set("tab", filters.tab);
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
