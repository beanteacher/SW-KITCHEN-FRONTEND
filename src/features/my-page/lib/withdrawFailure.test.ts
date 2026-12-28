import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api";
import { REAUTH_FAILED_MESSAGE, withdrawFailure } from "./withdrawFailure";

describe("회원 탈퇴 실패", () => {
  it("비밀번호가 틀리면 비밀번호 칸 아래에 알린다", () => {
    expect(withdrawFailure(new ApiError(400, "PASSWORD_MISMATCH", ""), "")).toEqual({
      kind: "message",
      message: "비밀번호가 맞지 않습니다.",
    });
  });

  it("소셜 다시 확인이 필요하면 그 소셜 로그인을 다시 하라고 한다", () => {
    expect(withdrawFailure(new ApiError(401, "REAUTH_REQUIRED", ""), "카카오")).toEqual({
      kind: "message",
      message: "카카오 로그인을 다시 해 주세요.",
    });
  });

  it("진행 중인 주문이 있으면 막힘 창, 그 밖은 서버 문구", () => {
    expect(withdrawFailure(new ApiError(409, "WITHDRAW_ORDER_IN_PROGRESS", ""), "")).toEqual({
      kind: "blocked",
    });
    expect(withdrawFailure(new ApiError(500, "INTERNAL_ERROR", "잠시 뒤 다시"), "")).toEqual({
      kind: "message",
      message: "잠시 뒤 다시",
    });
  });

  it("소셜 다시 확인에 실패하고 돌아온 문구", () => {
    expect(REAUTH_FAILED_MESSAGE).toBe(
      "본인 확인에 실패했습니다. 가입한 계정으로 다시 로그인해 주세요.",
    );
  });
});
