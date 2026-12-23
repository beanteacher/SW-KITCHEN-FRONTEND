import { describe, expect, it } from "vitest";
import { InquirySchema } from "./inquirySchema";

const messagesOf = (values: InquirySchema.FormValues) =>
  InquirySchema.FormSchema.safeParse(values).error?.issues.map((issue) => issue.message) ?? [];

describe("문의 작성 칸 검사", () => {
  it("1:1 문의는 종류를 고르지 않은 채 시작하고, 빈칸마다 문구를 준다", () => {
    expect(messagesOf(InquirySchema.emptyValues("PERSONAL"))).toEqual([
      "문의 종류를 선택해 주세요.",
      "제목을 입력해 주세요.",
      "내용을 입력해 주세요.",
    ]);
  });

  it("주문제작 문의는 종류를 묻지 않는다", () => {
    expect(
      messagesOf({ ...InquirySchema.emptyValues("CUSTOM"), title: "선반", body: "2단" }),
    ).toEqual([]);
  });

  it("공백·줄바꿈만 있으면 빈칸이다", () => {
    expect(messagesOf({ kind: "AS", title: "  ", body: "\n \n" })).toEqual([
      "제목을 입력해 주세요.",
      "내용을 입력해 주세요.",
    ]);
  });

  it("제목은 앞뒤 공백을 지우고, 내용은 쓴 그대로 보낸다", () => {
    expect(
      InquirySchema.toCreateBody({ kind: "AS", title: " 냉장고 ", body: "\n첫 줄\n" }),
    ).toEqual({
      kind: "AS",
      title: "냉장고",
      body: "\n첫 줄\n",
    });
  });
});
