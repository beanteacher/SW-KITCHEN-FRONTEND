import { expect, it, vi } from "vitest";
import { parseEstimateListFilters } from "../lib/estimateListFilters";
import EstimateManager from "./EstimateManager";

const search = vi.fn();
let filters: ReturnType<typeof parseEstimateListFilters>;

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => [initial, vi.fn()],
}));
vi.mock("../model/useEstimateListSearchParams", () => ({
  useEstimateListSearchParams: () => ({ filters, search }),
}));
vi.mock("@/entities/estimate", async (original) => ({
  ...(await original<typeof import("@/entities/estimate")>()),
  useAdminEstimates: () => ({ isPending: true }),
}));

it.each(["", "keyword=이전가게&sido=서울&sigungu=강남구"])(
  "견적에서 상태 선택과 검색 모두 새 검색어·지역과 추가 조건을 함께 전달한다 (%s)",
  (query) => {
    filters = parseEstimateListFilters(
      new URLSearchParams(`${query}&status=QUOTED&staff=3&from=2026-01-01&to=2026-01-31`),
      true,
    );
    const { status, staffId, from, to } = filters;
    const base = { keyword: "새가게", sido: "부산", sigungu: "해운대구" };

    const form = EstimateManager({ isAdmin: true }).props.children[1];
    const box = form.type(form.props).props;
    box.extraRows(base).props.onStatus("ORDERED");
    expect(search).toHaveBeenLastCalledWith({ ...base, status: "ORDERED", staffId, from, to });
    box.onSearch(base);

    expect(search).toHaveBeenLastCalledWith({ ...base, status, staffId, from, to });
  },
);
