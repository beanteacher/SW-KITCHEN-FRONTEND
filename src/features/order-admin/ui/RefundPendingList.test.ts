import { expect, it, vi } from "vitest";
import RefundPendingList from "./RefundPendingList";

const query = vi.fn();
const replace = vi.fn();
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: (options: unknown) => query(options),
  useQueryClient: () => ({}),
  useMutation: () => ({}),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (run: () => void) => run(),
  useState: (value: unknown) => [value, vi.fn()],
}));

it("빈 마지막 페이지를 교체한다", () => {
  const view = () => RefundPendingList({ page: 4, pageHref: (n) => "/refund?page=" + n });
  const url = "/refund?page=2";
  const empty = "환불 대기가 없습니다.";
  const data = { content: [], totalElements: 21, totalPages: 2 };
  query.mockReturnValue({ data, isPlaceholderData: true });
  expect(JSON.stringify(view())).toContain("불러오는 중…");
  expect(replace).not.toHaveBeenCalled();
  query.mockReturnValue({ data });
  expect(JSON.stringify(view())).not.toContain(empty);
  expect(replace).toHaveBeenCalledWith(url);
  query.mockReturnValue({ data: { ...data, totalElements: 0, totalPages: 0 } });
  expect(JSON.stringify(view())).toContain(empty);
  expect(replace).toHaveBeenCalledTimes(1);
});

it("조회 전과 실패 때는 건수를 숨기고 실제 빈 목록은 0건을 표시한다", () => {
  const view = () => JSON.stringify(RefundPendingList({ page: 1, pageHref: String }));
  const data = { content: [], totalElements: 0, totalPages: 0 };
  for (const result of [{ isPending: true }, { isError: true }, { data, isError: true }]) {
    query.mockReturnValue(result);
    expect(view()).not.toContain("환불 대기 ");
  }
  query.mockReturnValue({ data });
  expect(view()).toContain("환불 대기 ");
  expect(view()).toContain('"children":"0"');
});
