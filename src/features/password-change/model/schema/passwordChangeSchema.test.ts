import { describe, expect, it } from "vitest";
import { PasswordChangeSchema } from "./passwordChangeSchema";

const values = { currentPassword: "1234", newPassword: "1", newPasswordConfirm: "1" };

describe("비밀번호 변경 입력", () => {
  it("직원은 짧은 새 비밀번호도 받고, 고객은 규칙을 지켜야 한다", () => {
    expect(PasswordChangeSchema.StaffSchema.safeParse(values).success).toBe(true);
    expect(PasswordChangeSchema.CustomerSchema.safeParse(values).error?.issues[0].path).toEqual([
      "newPassword",
    ]);
  });

  it("새 비밀번호와 확인이 다르면 확인 칸에 오류를 붙인다", () => {
    const result = PasswordChangeSchema.StaffSchema.safeParse({
      ...values,
      newPasswordConfirm: "2",
    });

    expect(result.error?.issues[0].path).toEqual(["newPasswordConfirm"]);
  });
});

describe("비밀번호 변경 칸마다", () => {
  const errors = (
    schema: typeof PasswordChangeSchema.StaffSchema,
    change: Partial<typeof values>,
  ) => {
    const result = schema.safeParse({ ...values, ...change });
    return result.success ? [] : result.error.issues.map((issue) => [issue.path[0], issue.message]);
  };

  it("직원 새 비밀번호는 72바이트까지 받는다", () => {
    const max = "가".repeat(24);
    expect(
      errors(PasswordChangeSchema.StaffSchema, { newPassword: max, newPasswordConfirm: max }),
    ).toEqual([]);
  });

  it.each<[string, Partial<typeof values>, string, string]>([
    [
      "현재 비밀번호가 비면",
      { currentPassword: "" },
      "currentPassword",
      "현재 비밀번호를 입력해 주세요.",
    ],
    [
      "새 비밀번호가 비면",
      { newPassword: "", newPasswordConfirm: "" },
      "newPassword",
      "새 비밀번호를 입력해 주세요.",
    ],
    [
      "새 비밀번호가 72바이트를 넘으면",
      { newPassword: "가".repeat(25), newPasswordConfirm: "가".repeat(25) },
      "newPassword",
      "비밀번호가 너무 깁니다.",
    ],
    [
      "확인이 다르면",
      { newPasswordConfirm: "2" },
      "newPasswordConfirm",
      "새 비밀번호가 같지 않습니다.",
    ],
  ])("직원: %s 막는다", (_, change, field, message) => {
    expect(errors(PasswordChangeSchema.StaffSchema, change)).toEqual([[field, message]]);
  });

  it("고객: 현재 비밀번호가 비면 막는다", () => {
    const ok = { newPassword: "abcd123!", newPasswordConfirm: "abcd123!" };
    expect(errors(PasswordChangeSchema.CustomerSchema, ok)).toEqual([]);
    expect(errors(PasswordChangeSchema.CustomerSchema, { ...ok, currentPassword: "" })).toEqual([
      ["currentPassword", "현재 비밀번호를 입력해 주세요."],
    ]);
  });
});
