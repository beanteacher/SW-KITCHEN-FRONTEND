import { describe, expect, it } from "vitest";
import { SignupSchema } from "./signupSchema";

const valid = { userId: "kitchen01", password: "abcd123!", passwordConfirm: "abcd123!" };

describe("아이디·비밀번호 입력", () => {
  it("규칙에 맞으면 받는다", () => {
    expect(SignupSchema.AccountSchema.safeParse(valid).success).toBe(true);
  });

  it("대문자 아이디, 특수문자 없는 비밀번호, 다른 확인 값은 그 칸에 오류를 붙인다", () => {
    const paths = (values: typeof valid) =>
      SignupSchema.AccountSchema.safeParse(values).error?.issues.map((issue) => issue.path[0]);

    expect(paths({ ...valid, userId: "Kitchen1" })).toEqual(["userId"]);
    expect(paths({ ...valid, password: "abcd1234", passwordConfirm: "abcd1234" })).toEqual([
      "password",
    ]);
    expect(paths({ ...valid, passwordConfirm: "abcd123?" })).toEqual(["passwordConfirm"]);
  });
});

describe("아이디·비밀번호 칸마다", () => {
  const errors = (values: typeof valid) => {
    const result = SignupSchema.AccountSchema.safeParse(values);
    return result.success ? [] : result.error.issues.map((issue) => [issue.path[0], issue.message]);
  };

  it("아이디 4자·20자는 통과한다", () => {
    expect(errors({ ...valid, userId: "abcd" })).toEqual([]);
    expect(errors({ ...valid, userId: "a".repeat(20) })).toEqual([]);
  });

  it.each<[string, Partial<typeof valid>, string, string]>([
    ["아이디가 3자면", { userId: "abc" }, "userId", "영문 소문자·숫자 4~20자로 입력해 주세요."],
    [
      "아이디가 21자면",
      { userId: "a".repeat(21) },
      "userId",
      "영문 소문자·숫자 4~20자로 입력해 주세요.",
    ],
    [
      "비밀번호 확인이 다르면",
      { passwordConfirm: "abcd123?" },
      "passwordConfirm",
      "비밀번호가 같지 않습니다.",
    ],
  ])("%s 막는다", (_, change, field, message) => {
    expect(errors({ ...valid, ...change })).toEqual([[field, message]]);
  });
});
