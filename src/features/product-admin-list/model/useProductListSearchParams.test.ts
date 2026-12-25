import { beforeEach, expect, it, vi } from "vitest";
import { useProductListSearchParams } from "./useProductListSearchParams";

const push = vi.fn();
let query: string;
let ref: { current: unknown } | undefined;
let previous: unknown[] | undefined;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/products",
  useSearchParams: () => new URLSearchParams(query),
}));

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef(initial: unknown) {
    return (ref ??= { current: initial });
  },
  useEffect(run: () => void, deps: unknown[]) {
    if (!previous || deps.some((value, i) => !Object.is(value, previous?.[i]))) run();
    previous = deps;
  },
}));

beforeEach(() => {
  push.mockClear();
  query = "";
  ref = undefined;
  previous = undefined;
});

it("주소가 바뀌기 전에 검색해도 방금 고른 대분류를 유지한다", () => {
  useProductListSearchParams().applyFilters({ categoryId: 7 });
  const list = useProductListSearchParams();
  expect(list.filters.categoryId).toBeNull();
  expect(list.hrefWith({ page: 2 })).toBe("/products?page=2");
  list.applyFilters({ keyword: "sink" });
  expect(push).toHaveBeenNthCalledWith(2, "/products?keyword=sink&categoryId=7", { scroll: false });
});

it("초기화 직후 검색하면 이전 조건이 남지 않는다", () => {
  query = "categoryId=7&salesType=NEW&page=3";
  const list = useProductListSearchParams();
  list.resetFilters();
  list.applyFilters({ keyword: "sink" });
  expect(push).toHaveBeenNthCalledWith(2, "/products?keyword=sink", { scroll: false });
});

it("주소가 바뀌면 새 주소의 조건에서 검색한다", () => {
  useProductListSearchParams().applyFilters({ categoryId: 7 });
  query = "categoryId=3&page=2";
  useProductListSearchParams().applyFilters({ keyword: "sink" });
  expect(push).toHaveBeenNthCalledWith(2, "/products?keyword=sink&categoryId=3", { scroll: false });
});
