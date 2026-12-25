import { expect, it, vi } from "vitest";
import { parseAllListFilters } from "../lib/allListFilters";
import EstimateAllManager from "./EstimateAllManager";

const search = vi.fn();
let filters: ReturnType<typeof parseAllListFilters>;

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => [initial, vi.fn()],
}));
vi.mock("../model/useAllListSearchParams", () => ({
  useAllListSearchParams: () => ({ filters, search }),
}));
vi.mock("@/entities/estimate", async (original) => ({
  ...(await original<typeof import("@/entities/estimate")>()),
  useAdminAllEstimates: () => ({ isPending: true }),
}));

it.each(["", "keyword=이전가게&sido=서울&sigungu=강남구"])(
  "전체 견적에서 새 검색어와 지역을 추가 조건과 함께 전달한다 (%s)",
  (query) => {
    filters = parseAllListFilters(
      new URLSearchParams(`${query}&status=QUOTED&staff=3&from=2026-01-01&to=2026-01-31`),
    );
    const { statuses, staffId, from, to } = filters;
    const base = { keyword: "새가게", sido: "부산", sigungu: "해운대구" };

    EstimateAllManager().props.children[1].props.onSearch(base);

    expect(search).toHaveBeenLastCalledWith({ ...base, statuses, staffId, from, to });
  },
);
