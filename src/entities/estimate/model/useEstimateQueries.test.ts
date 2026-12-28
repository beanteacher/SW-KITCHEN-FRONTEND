import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { estimateKeys, useAdminEstimate } from "./useEstimateQueries";

const { useQuery, adminDetail } = vi.hoisted(() => ({
  useQuery: vi.fn(),
  adminDetail: vi.fn(),
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery,
}));
vi.mock("../api/estimateApi", () => ({ EstimateApi: { adminDetail } }));

it("방금 조회한 견적도 작성 화면을 열면 다시 요청한다", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });
  client.setQueryData(estimateKeys.adminDetail(7), { id: 7 });
  adminDetail.mockResolvedValue({ id: 7 });

  useAdminEstimate(7);
  const observer = new QueryObserver(client, useQuery.mock.calls[0][0]);
  const unsubscribe = observer.subscribe(() => {});
  try {
    expect(adminDetail).toHaveBeenCalledWith(7);
    await vi.waitFor(() => expect(observer.getCurrentResult().isFetchedAfterMount).toBe(true));
  } finally {
    unsubscribe();
    client.clear();
  }
});
