import { describe, expect, it } from "vitest";
import { IDENTITY_CANCELLED } from "@/entities/member";
import { ApiError } from "@/shared/api";
import { identityFailureMessage, linkFailureMessage } from "./socialSignupFailure";

describe("소셜 가입 본인확인 실패", () => {
  it("만 14세 미만이면 가입할 수 없다고 한다", () => {
    expect(identityFailureMessage(new ApiError(400, "UNDER_AGE", ""))).toBe(
      "만 14세 미만은 가입할 수 없습니다.",
    );
  });

  it("업체 창을 닫았거나 연결이 끊기면 다시 하라고 하고, 서버가 막으면 서버 문구", () => {
    expect(identityFailureMessage(new ApiError(0, IDENTITY_CANCELLED, ""))).toBe(
      "본인확인을 마치지 못했습니다. 다시 시도해 주세요.",
    );
    expect(identityFailureMessage(new Error("network"))).toBe(
      "본인확인을 마치지 못했습니다. 다시 시도해 주세요.",
    );
    expect(identityFailureMessage(new ApiError(409, "DUPLICATE_CI", "이미 가입했습니다."))).toBe(
      "이미 가입했습니다.",
    );
  });
});

describe("소셜 계정 연결 실패", () => {
  it("비밀번호가 틀리면 그 칸에 알리고, 그 밖은 서버 문구", () => {
    expect(linkFailureMessage(new ApiError(400, "PASSWORD_MISMATCH", ""))).toBe(
      "비밀번호가 맞지 않습니다.",
    );
    expect(linkFailureMessage(new ApiError(500, "INTERNAL_ERROR", "잠시 뒤 다시"))).toBe(
      "잠시 뒤 다시",
    );
  });
});
