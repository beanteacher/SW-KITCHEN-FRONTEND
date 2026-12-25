import { expect, it, vi } from "vitest";
import { ErrorView } from "@/shared/ui";
import EstimatePanel from "./EstimatePanel";

const refetch = vi.fn();
vi.mock("@/entities/estimate", () => ({ useAdminEstimate: () => ({ isError: true, refetch }) }));
it("견적서 조회 실패 시 관리자 안내에서 다시 조회한다", () => {
  const error = EstimatePanel({ estimateId: 1, title: "", onClose: vi.fn() }).props.children;
  expect(error.type).toBe(ErrorView);
  expect(error.props.variant).toBe("admin");
  error.props.onRetry();
  expect(refetch).toHaveBeenCalledOnce();
});
