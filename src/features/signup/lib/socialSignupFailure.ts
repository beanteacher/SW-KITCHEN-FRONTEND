import { IDENTITY_CANCELLED } from "@/entities/member";
import { ApiError } from "@/shared/api";

// 소셜 가입 본인확인이 실패했을 때 약관 아래에 보일 문구. 업체 창을 닫았으면 다시 하라고 한다
export function identityFailureMessage(error: Error): string {
  if (error instanceof ApiError && error.code === "UNDER_AGE")
    return "만 14세 미만은 가입할 수 없습니다.";
  return error instanceof ApiError && error.code !== IDENTITY_CANCELLED
    ? error.message
    : "본인확인을 마치지 못했습니다. 다시 시도해 주세요.";
}

// 이미 있는 계정에 소셜 로그인을 연결하다 실패했을 때 비밀번호 칸 아래 문구
export function linkFailureMessage(error: Error): string {
  if (error instanceof ApiError && error.code === "PASSWORD_MISMATCH")
    return "비밀번호가 맞지 않습니다.";
  return error.message;
}
