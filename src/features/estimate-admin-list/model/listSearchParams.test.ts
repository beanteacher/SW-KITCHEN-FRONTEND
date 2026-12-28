import { expect, it, vi } from "vitest";
import { REQUEST_TABS } from "../lib/requestListFilters";
import { useAllListSearchParams } from "./useAllListSearchParams";
import { useRequestListSearchParams } from "./useRequestListSearchParams";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/estimates",
  useSearchParams: () => new URLSearchParams("keyword=old&page=3"),
}));

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: (current: unknown) => ({ current }),
  useEffect: (run: () => void) => run(),
}));

it.each([
  ["전체 견적", useAllListSearchParams],
  ["견적 요청", () => useRequestListSearchParams(REQUEST_TABS)],
] as const)("%s에서 검색 직후 정렬해도 검색어를 유지한다", (_, useList) => {
  const list = useList();
  if ("tabHref" in list) list.search({ keyword: " sink ", sido: "", sigungu: "" });
  else list.search({ ...list.filters, keyword: " sink " });
  expect(list.hrefWith({ page: 2 })).toBe("/estimates?keyword=old&page=2");
  if ("tabHref" in list)
    expect(list.tabHref("assigned")).toBe("/estimates?tab=assigned&keyword=old");
  list.sort("OPEN_DATE_ASC");
  expect(push).toHaveBeenLastCalledWith("/estimates?keyword=sink&order=OPEN_DATE_ASC", {
    scroll: false,
  });
});

it.each([
  ["전체 견적", useAllListSearchParams],
  ["견적 요청", () => useRequestListSearchParams(REQUEST_TABS)],
] as const)("%s에서 초기화 직후 정렬하면 이전 검색어가 남지 않는다", (_, useList) => {
  const list = useList();
  list.reset();
  list.sort("OPEN_DATE_ASC");
  expect(push).toHaveBeenLastCalledWith("/estimates?order=OPEN_DATE_ASC", { scroll: false });
});
