import { describe, expect, it } from "vitest";
import { parseListFilters, toAdminSearchParams, toListQuery } from "./requestListFilters";

const parse = (query: string) => parseListFilters(new URLSearchParams(query));
const toRequestListQuery = (filters: ReturnType<typeof parse>) => toListQuery(filters);

describe("견적 요청 목록 주소 조건", () => {
  it("검색어·지역·정렬·페이지를 읽고 그대로 다시 쓴다", () => {
    const query = "keyword=김주방&sido=경기&sigungu=광주시&order=CREATED_DESC&page=3";
    const filters = parse(query);
    expect(filters).toEqual({
      keyword: "김주방",
      sido: "경기",
      sigungu: "광주시",
      orderBy: "CREATED_DESC",
      page: 3,
    });
    expect(new URLSearchParams(toRequestListQuery(filters))).toEqual(new URLSearchParams(query));
  });

  it("아무것도 없으면 오래된 요청순·1페이지이고, 주소에 아무것도 남기지 않는다", () => {
    const filters = parse("");
    expect(filters).toMatchObject({ orderBy: "CREATED_ASC", page: 1 });
    expect(toRequestListQuery(filters)).toBe("");
    expect(toListQuery(parse("tab=assigned&order=CREATED_ASC"))).toBe("");
  });

  it("이상한 탭·정렬·페이지, 시·도 없는 시·군·구는 없는 것으로 본다", () => {
    expect(parse("tab=all&order=PRICE&page=-2&sigungu=중구")).toEqual({
      keyword: "",
      sido: "",
      sigungu: "",
      orderBy: "CREATED_ASC",
      page: 1,
    });
    expect(parse("sido=서울&sigungu=광주시")).toMatchObject({ sido: "서울", sigungu: "" });
  });
});

describe("견적 요청 목록 서버 조건", () => {
  it("미배정 상태와 정렬을 항상 보낸다", () => {
    expect(toAdminSearchParams(parse("sido=서울&sigungu=중구"))).toEqual({
      status: "REQUESTED",
      keyword: undefined,
      regionSido: "서울",
      regionSigungu: "중구",
      orderBy: "CREATED_ASC",
      page: 1,
      size: 20,
    });
    expect(toAdminSearchParams(parse("tab=assigned&order=OPEN_DATE_ASC"))).toMatchObject({
      status: "REQUESTED",
      orderBy: "OPEN_DATE_ASC",
    });
  });

  it("빈 검색어·지역은 보내지 않는다", () => {
    const params = toAdminSearchParams(parse("keyword=%20%20"));
    expect(params.keyword).toBeUndefined();
    expect(params.regionSido).toBeUndefined();
    expect(params.regionSigungu).toBeUndefined();
  });
});
