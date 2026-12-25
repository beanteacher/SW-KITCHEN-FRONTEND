import { expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import InquiryForm from "./InquiryForm";

const push = vi.fn(),
  setError = vi.fn(),
  reset = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useId: () => "id",
  useState: () => [true, vi.fn()],
}));
vi.mock("@/shared/lib", async (original) => ({
  ...(await original<typeof import("@/shared/lib")>()),
  useLeaveGuard: () => ({}),
}));
vi.mock("../model/useCreateInquiry", () => ({
  useCreateInquiry: () => ({
    mutateAsync: async () => {
      throw new ApiError(401, "", "");
    },
  }),
}));
vi.mock("react-hook-form", async (original) => ({
  ...(await original<typeof import("react-hook-form")>()),
  useWatch: () => "CUSTOM",
  useForm: () => ({
    register: vi.fn(),
    setError,
    reset,
    getValues: () => ({ kind: "CUSTOM", title: "문의", body: "내용" }),
    formState: { errors: {} },
    handleSubmit: vi.fn(),
  }),
}));
it("문의 등록 중 인증 만료 시 입력값과 화면을 유지한다", async () => {
  const view = InquiryForm({ board: "CUSTOM" });
  await view.props.children[2].props.actions.props.children[1].props.onClick();
  expect(setError).toHaveBeenCalledWith("root", {
    message: "로그인이 풀렸습니다. 다시 로그인해 주세요.",
  });
  expect(push).not.toHaveBeenCalled();
  expect(reset).not.toHaveBeenCalled();
});
