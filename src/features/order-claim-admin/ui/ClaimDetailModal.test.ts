import { expect, it, vi } from "vitest";
import { ErrorView } from "@/shared/ui";
import ClaimDetailModal from "./ClaimDetailModal";

const refetch = vi.fn();
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: () => [null, vi.fn()],
}));
vi.mock("../model/useClaimActions", () => ({ useClaimActions: () => ({}) }));
vi.mock("@/entities/order", async (original) => ({
  ...(await original<typeof import("@/entities/order")>()),
  useAdminClaim: () => ({ error: new TypeError(), refetch }),
}));

it("신청 조회 실패 시 관리자 안내에서 다시 조회한다", () => {
  const modal = ClaimDetailModal({ claimId: 1, onClose: vi.fn(), onAlreadyProcessed: vi.fn() });
  const error = modal.props.children[0];
  expect(error.type).toBe(ErrorView);
  expect(error.props.variant).toBe("admin");
  error.props.onRetry();
  expect(refetch).toHaveBeenCalledOnce();
});
