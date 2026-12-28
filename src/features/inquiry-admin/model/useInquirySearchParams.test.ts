import { beforeEach, expect, it, vi } from "vitest";
import { useInquirySearchParams } from "./useInquirySearchParams";

const replace = vi.fn();
let query: string;
let ref: { current: unknown } | undefined;
let previous: unknown[] | undefined;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/inquiry",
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
  replace.mockClear();
  query = "";
  ref = undefined;
  previous = undefined;
});

it("종류 직후 상태를 골라도 두 조건을 함께 적용한다", () => {
  useInquirySearchParams().apply({ kind: "AS" });
  const list = useInquirySearchParams();
  expect(list.getHref(2)).toBe("/inquiry?page=2");
  list.apply({ status: "WAITING" });
  expect(replace).toHaveBeenNthCalledWith(2, "/inquiry?kind=as&status=waiting", { scroll: false });
});

it("초기화 직후 종류를 고르면 이전 상태가 남지 않는다", () => {
  query = "kind=general&status=answered&page=3";
  const list = useInquirySearchParams();
  list.apply({ kind: undefined, status: undefined });
  list.apply({ kind: "AS" });
  expect(replace).toHaveBeenNthCalledWith(2, "/inquiry?kind=as", { scroll: false });
});

it("주소가 바뀌면 새 주소의 종류에 상태를 적용한다", () => {
  useInquirySearchParams().apply({ kind: "AS" });
  query = "kind=custom&page=3";
  useInquirySearchParams().apply({ status: "WAITING" });
  expect(replace).toHaveBeenNthCalledWith(2, "/inquiry?kind=custom&status=waiting", {
    scroll: false,
  });
});
