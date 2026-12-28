import { expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import AccountForm from "./AccountForm";

const setError = vi.fn();
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: vi.fn(),
  useState: () => [null, vi.fn()],
}));
vi.mock("../model/useSignupActions", () => ({ useCheckUserId: () => ({}) }));
vi.mock("react-hook-form", async (original) => ({
  ...(await original<typeof import("react-hook-form")>()),
  useWatch: () => ["", "", ""],
  useForm: () => ({
    register: vi.fn(),
    setError,
    formState: { errors: {} },
    handleSubmit: (fn: unknown) => fn,
  }),
}));
it.each(["agreements.terms", "userId", "password", null])(
  "가입 오류를 보이는 곳에 표시한다 (%s)",
  (field) => {
    setError.mockClear();
    const error = field
      ? new ApiError(400, "VALIDATION_ERROR", "", [{ field, message: "x" }])
      : new TypeError();
    const form = AccountForm({
      verified: { name: "", phone: "", birthDate: "" },
      onReadyChange: vi.fn(),
      onSubmit: (_, fail) => fail(error),
    });
    form.props.onSubmit({});
    if (field === "userId" || field === "password")
      expect(setError).toHaveBeenCalledWith(field, expect.objectContaining({ message: "x" }), {
        shouldFocus: true,
      });
    else
      expect(setError).toHaveBeenCalledWith("root", {
        message: "가입하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
      });
  },
);
