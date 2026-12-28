import { describe, expect, it } from "vitest";
import { parseArticleParams, toArticleQuery } from "../../lib/articleBoard";
import { ArticleSchema } from "./articleSchema";

const messagesOf = (board: "notice" | "faq", values: ArticleSchema.FormValues) =>
  ArticleSchema.formSchema(board)
    .safeParse(values)
    .error?.issues.map((issue) => issue.message) ?? [];

describe("공지·FAQ 칸 검사", () => {
  it("새 글은 숨김으로 시작한다", () => {
    expect(ArticleSchema.EMPTY.published).toBe(false);
  });

  it("게시판마다 칸 이름에 맞는 문구를 준다", () => {
    const blank = { title: " ", body: "\n", published: false };
    expect(messagesOf("notice", blank)).toEqual(["제목을 입력해 주세요.", "본문을 입력해 주세요."]);
    expect(messagesOf("faq", blank)).toEqual(["질문을 입력해 주세요.", "답변을 입력해 주세요."]);
  });
});

describe("공지·FAQ 관리 주소", () => {
  it("처음은 공지사항 1페이지이고 주소에 남기지 않는다", () => {
    expect(parseArticleParams(new URLSearchParams(""))).toEqual({ board: "notice", page: 1 });
    expect(toArticleQuery({ board: "notice", page: 1 })).toBe("");
  });

  it("탭·페이지를 읽고 쓴다", () => {
    expect(toArticleQuery({ board: "faq", page: 2 })).toBe("tab=faq&page=2");
    expect(parseArticleParams(new URLSearchParams("tab=faq&page=2"))).toEqual({
      board: "faq",
      page: 2,
    });
  });
});
