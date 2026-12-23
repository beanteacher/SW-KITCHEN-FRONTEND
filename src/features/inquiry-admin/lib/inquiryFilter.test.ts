import { describe, expect, it } from "vitest";
import { parseInquiryFilter, toInquiryQuery } from "./inquiryFilter";

const parse = (query: string) => parseInquiryFilter(new URLSearchParams(query));

describe("문의 관리 주소", () => {
  it("조건이 없으면 전체 1페이지이고 주소에 남기지 않는다", () => {
    expect(parse("")).toEqual({ kind: undefined, status: undefined, page: 1 });
    expect(toInquiryQuery({ page: 1 })).toBe("");
  });

  it("종류와 상태를 함께 읽고 쓴다", () => {
    const filter = { kind: "AS", status: "WAITING", page: 2 } as const;
    expect(toInquiryQuery(filter)).toBe("kind=as&status=waiting&page=2");
    expect(parse("kind=as&status=waiting&page=2")).toEqual(filter);
  });

  it("이상한 값은 버린다", () => {
    expect(parse("kind=x&status=y&page=-1")).toEqual({
      kind: undefined,
      status: undefined,
      page: 1,
    });
  });
});
