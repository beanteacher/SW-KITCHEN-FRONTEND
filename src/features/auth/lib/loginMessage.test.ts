import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api";
import { loginFailMessage } from "./loginMessage";

describe("로그인 실패 문구", () => {
  it("실패가 없으면 문구가 없다", () => {
    expect(loginFailMessage(null, false)).toBeNull();
  });

  it.each([
    ["LOGIN_FAILED", "아이디 또는 비밀번호가 맞지 않습니다."],
    ["CAPTCHA_REQUIRED", "보안문자를 확인해 주세요."],
    ["LOGIN_RATE_LIMITED", "로그인 시도가 너무 많습니다. 10분 뒤 다시 시도해 주세요."],
    ["ACCOUNT_SUSPENDED", "사용이 정지된 계정입니다. 관리자에게 문의해 주세요."],
    ["INTERNAL_ERROR", "로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요."],
  ])("%s 는 그 문구를 보인다", (code, message) => {
    expect(loginFailMessage(new ApiError(400, code, ""), false)).toBe(message);
  });

  it("연결이 끊긴 오류도 잠시 뒤 다시 하라고 한다", () => {
    expect(loginFailMessage(new Error("network"), false)).toBe(
      "로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    );
  });

  it("소셜 로그인에서 실패하고 돌아오면 그 문구를 보인다", () => {
    expect(loginFailMessage(null, true)).toBe(
      "카카오·네이버 로그인을 하지 못했습니다. 다시 시도해 주세요.",
    );
  });
});
