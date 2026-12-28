import { expect, it, vi } from "vitest";
import ClaimManager from "./ClaimManager";

const query = vi.fn();
const replace = vi.fn();
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: (options: unknown) => query(options),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/claims",
  useSearchParams: () => new URLSearchParams("tab=approved&page=4"),
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (run: () => void) => run(),
  useState: (value: unknown) => [value, vi.fn()],
}));

it("빈 마지막 페이지를 교체한다", () => {
  const view = ClaimManager;
  const url = "/claims?tab=approved&page=2";
  const empty = "신청이 없습니다.";
  const data = { content: [], totalElements: 21, totalPages: 2 };
  query.mockReturnValue({ data, isPlaceholderData: true });
  view();
  expect(replace).not.toHaveBeenCalled();
  query.mockReturnValue({ data });
  expect(JSON.stringify(view())).not.toContain(empty);
  expect(replace).toHaveBeenCalledWith(url);
  query.mockReturnValue({ data: { ...data, totalElements: 0, totalPages: 0 } });
  expect(JSON.stringify(view())).toContain(empty);
  expect(replace).toHaveBeenCalledTimes(1);
});
