import { describe, expect, it } from "vitest";
import {
  categorySelection,
  parseProductListFilters,
  toProductListQuery,
} from "./productListFilters";

describe("제품 관리 목록의 주소 조건", () => {
  it("주소의 조건을 읽고, 같은 조건을 다시 주소로 만든다", () => {
    const query = "keyword=%EB%83%89%EC%9E%A5%EA%B3%A0&categoryId=3&salesType=USED&page=2";
    const filters = parseProductListFilters(new URLSearchParams(query));

    expect(filters).toEqual({ keyword: "냉장고", categoryId: 3, salesType: "USED", page: 2 });
    expect(toProductListQuery(filters)).toBe(query);
  });

  it("이상한 값은 조건이 없는 것으로 보고, 빈 조건과 1페이지는 주소에서 뺀다", () => {
    const filters = parseProductListFilters(
      new URLSearchParams("categoryId=abc&salesType=toString&page=-1"),
    );

    expect(filters).toEqual({ keyword: "", categoryId: null, salesType: null, page: 1 });
    expect(toProductListQuery(filters)).toBe("");
  });
});

describe("분류 고르기", () => {
  const tree = [
    {
      id: 1,
      name: "냉장",
      children: [
        { id: 11, name: "업소용" },
        { id: 12, name: "테이블" },
      ],
    },
    { id: 2, name: "작업대", children: [] },
  ];

  it("중분류를 고르면 그 부모 대분류도 고른 것으로 본다", () => {
    expect(categorySelection(tree, 12)).toEqual({ bigId: 1, midId: 12, mids: tree[0].children });
  });

  it("대분류만 골랐거나 아무것도 안 고르면 중분류는 비어 있다", () => {
    expect(categorySelection(tree, 1)).toEqual({ bigId: 1, midId: null, mids: tree[0].children });
    expect(categorySelection(tree, null)).toEqual({ bigId: null, midId: null, mids: [] });
  });
});
