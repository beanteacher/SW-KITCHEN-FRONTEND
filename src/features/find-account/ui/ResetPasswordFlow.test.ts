import { expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import ResetPasswordFlow from "./ResetPasswordFlow";

const setError = vi.fn(),
  mutate = vi.fn();
let step: string;
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (value: unknown) => [value === "userId" ? step : value, setError],
}));
vi.mock("react-hook-form", async (original) => ({
  ...(await original<typeof import("react-hook-form")>()),
  useWatch: () => ["", ""],
  useForm: () => ({ formState: { errors: {} } }),
}));
vi.mock("../model/useFindAccountActions", () => ({
  useCheckUserId: () => ({ mutate }),
  useFindId: () => ({ mutate }),
  useResetPassword: () => ({}),
}));
vi.mock("@/entities/member", async (original) => ({
  ...(await original<typeof import("@/entities/member")>()),
  useVerifyIdentity: () => ({
    mutate: (_: unknown, options: { onSuccess: () => void }) => options.onSuccess(),
  }),
}));
const failed = "확인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
it.each([
  ["userId", new ApiError(400, "VALIDATION_ERROR", ""), "가입되지 않은 아이디입니다."],
  ["userId", new ApiError(500, "VALIDATION_ERROR", ""), failed],
  ["userId", new TypeError(), failed],
  [
    "verify",
    new ApiError(404, "ACCOUNT_NOT_FOUND", ""),
    "입력한 아이디는 본인확인한 분의 계정이 아닙니다. 아이디를 다시 확인해 주세요.",
  ],
  [
    "verify",
    new ApiError(400, "IDENTITY_VERIFICATION_REQUIRED", ""),
    "본인확인한 지 10분이 지났습니다. 다시 본인확인해 주세요.",
  ],
  ["verify", new TypeError(), failed],
  ["verify", new ApiError(500, "UNKNOWN", ""), failed],
] as const)("%s 단계 오류를 구분한다 (%s)", (stage, error, message) => {
  step = stage;
  mutate.mockImplementationOnce((_, options) => options.onError(error));
  const body = ResetPasswordFlow().props.children[1];
  if (stage === "userId") body.props.onSubmit({ preventDefault: vi.fn() });
  else body.props.children[2].props.children[0].props.onClick();
  expect(setError).toHaveBeenLastCalledWith(message);
});
