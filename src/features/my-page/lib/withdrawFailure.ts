import { ApiError } from "@/shared/api";

export const REAUTH_FAILED_MESSAGE =
  "본인 확인에 실패했습니다. 가입한 계정으로 다시 로그인해 주세요.";

export type WithdrawFailure = { kind: "blocked" } | { kind: "message"; message: string };

// 탈퇴가 서버에서 막혔을 때 창에 무엇을 보일지. 진행 중인 주문·반품·교환이 있으면 막힘 창
export function withdrawFailure(error: Error, providerName: string): WithdrawFailure {
  if (error instanceof ApiError && error.code === "PASSWORD_MISMATCH")
    return { kind: "message", message: "비밀번호가 맞지 않습니다." };
  if (error instanceof ApiError && error.code === "REAUTH_REQUIRED")
    return { kind: "message", message: `${providerName} 로그인을 다시 해 주세요.` };
  if (error instanceof ApiError && error.code === "WITHDRAW_ORDER_IN_PROGRESS")
    return { kind: "blocked" };
  return { kind: "message", message: error.message };
}
