import { isValidElement } from "react";
import { expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import DisputePanel from "./DisputePanel";
import InquiryPanel from "./InquiryPanel";

const query = vi.fn();
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useQuery: (options: unknown) => query(options),
  useQueryClient: () => ({}),
  useMutation: () => ({}),
}));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: () => ({ current: null }),
  useState: (value: unknown) => [value, vi.fn()],
}));
vi.mock("@/shared/lib", async (original) => ({
  ...(await original<typeof import("@/shared/lib")>()),
  useLeaveGuard: () => ({}),
}));

it.each([DisputePanel, InquiryPanel])("%s 상세가 없어지면 캐시를 숨긴다", (panel) => {
  const data = {
    title: "이전 제목",
    customerName: "이전 이름",
    body: "이전 내용",
    phone: "01012345678",
    status: "WAITING",
  };
  query.mockReturnValue({ data, isError: true, error: new ApiError(404, "NOT_FOUND", "없는 글") });
  const tree = JSON.stringify(panel({ id: 1, onClose: vi.fn() }), (_, value) =>
    isValidElement<{ open?: boolean }>(value) && value.props.open === false ? null : value,
  );
  expect(query).toHaveBeenCalledWith(expect.objectContaining({ gcTime: 0, staleTime: 0 }));
  expect(tree).toContain("없는 글");
  expect(tree).not.toMatch(/이전|010|답변 등록/);
});
