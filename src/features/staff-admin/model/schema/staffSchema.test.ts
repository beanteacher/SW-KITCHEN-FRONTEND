import { describe, expect, it } from "vitest";
import { StaffSchema } from "./staffSchema";

const valid = {
  userId: "staff02",
  name: "이담당",
  role: "STAFF",
  password: "1",
  passwordConfirm: "1",
  phone: "",
};

describe("직원 추가 입력", () => {
  it("짧은 비밀번호도 받는다 (직원은 길이 규칙이 없다)", () => {
    expect(StaffSchema.CreateSchema.safeParse(valid).success).toBe(true);
  });

  it("아이디 형식이 틀리거나 비밀번호 확인이 다르면 그 칸에 오류를 붙인다", () => {
    const badId = StaffSchema.CreateSchema.safeParse({ ...valid, userId: "Staff" });
    const mismatch = StaffSchema.CreateSchema.safeParse({ ...valid, passwordConfirm: "2" });

    expect(badId.error?.issues[0].path).toEqual(["userId"]);
    expect(mismatch.error?.issues[0].path).toEqual(["passwordConfirm"]);
  });

  it("연락처는 비워도 되고, 줄표를 빼고 숫자만 보낸다", () => {
    expect(StaffSchema.CreateSchema.parse(valid).phone).toBe("");
    expect(StaffSchema.CreateSchema.parse({ ...valid, phone: "010-1234-5678" }).phone).toBe(
      "01012345678",
    );
    expect(
      StaffSchema.PhoneSchema.safeParse({ phone: "02-123-4567" }).error?.issues[0].path,
    ).toEqual(["phone"]);
  });
});

describe("직원 추가 칸마다", () => {
  const errors = (values: typeof valid) => {
    const result = StaffSchema.CreateSchema.safeParse(values);
    return result.success ? [] : result.error.issues.map((issue) => [issue.path[0], issue.message]);
  };

  it("끝값은 통과한다 (비밀번호는 72바이트까지)", () => {
    expect(
      errors({
        ...valid,
        userId: "a".repeat(20),
        name: "가".repeat(20),
        phone: "0111234567",
        password: "가".repeat(24),
        passwordConfirm: "가".repeat(24),
      }),
    ).toEqual([]);
    expect(errors({ ...valid, userId: "abcd" })).toEqual([]);
  });

  it.each<[string, Partial<typeof valid>, string, string]>([
    ["아이디가 3자면", { userId: "abc" }, "userId", "아이디는 영문 소문자·숫자 4~20자입니다."],
    [
      "아이디가 21자면",
      { userId: "a".repeat(21) },
      "userId",
      "아이디는 영문 소문자·숫자 4~20자입니다.",
    ],
    ["이름이 비면", { name: " " }, "name", "이름을 입력해 주세요."],
    ["이름이 20자를 넘으면", { name: "가".repeat(21) }, "name", "이름은 20자 이하입니다."],
    [
      "휴대폰 번호가 01로 시작하지 않으면",
      { phone: "0212345678" },
      "phone",
      "휴대폰 번호는 01로 시작하는 숫자 10~11자리입니다.",
    ],
    [
      "휴대폰 번호가 12자리면",
      { phone: "010123456789" },
      "phone",
      "휴대폰 번호는 01로 시작하는 숫자 10~11자리입니다.",
    ],
    [
      "비밀번호가 비면",
      { password: "", passwordConfirm: "" },
      "password",
      "비밀번호를 입력해 주세요.",
    ],
    [
      "비밀번호가 72바이트를 넘으면",
      { password: "가".repeat(25), passwordConfirm: "가".repeat(25) },
      "password",
      "비밀번호가 너무 깁니다.",
    ],
    [
      "비밀번호 확인이 다르면",
      { passwordConfirm: "2" },
      "passwordConfirm",
      "비밀번호가 같지 않습니다.",
    ],
  ])("%s 막는다", (_, change, field, message) => {
    expect(errors({ ...valid, ...change })).toEqual([[field, message]]);
  });

  it("비밀번호 변경 창도 같은 규칙이다", () => {
    expect(
      StaffSchema.PasswordSchema.safeParse({ password: "", passwordConfirm: "" }).error?.issues[0]
        .message,
    ).toBe("비밀번호를 입력해 주세요.");
  });
});
