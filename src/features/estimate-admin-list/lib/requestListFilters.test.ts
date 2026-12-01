import { describe, expect, it } from "vitest";
import {
  QUOTED_TABS,
  REQUEST_TABS,
  parseListFilters,
  toAdminSearchParams,
  toListQuery,
} from "./requestListFilters";

const parse = (query: string) => parseListFilters(new URLSearchParams(query), REQUEST_TABS);
const toRequestListQuery = (filters: ReturnType<typeof parse>) =>
  toListQuery(filters, REQUEST_TABS);

describe("견적 요청 목록 주소 조건", () => {
  it("탭·검색어·지역·정렬·페이지를 읽고 그대로 다시 쓴다", () => {
    const query = "tab=assigned&keyword=김주방&sido=경기&sigungu=광주시&order=CREATED_DESC&page=3";
    const filters = parse(query);
    expect(filters).toEqual({
      tab: "assigned",
      keyword: "김주방",
      sido: "경기",
      sigungu: "광주시",
      orderBy: "CREATED_DESC",
      page: 3,
    });
    expect(new URLSearchParams(toRequestListQuery(filters))).toEqual(new URLSearchParams(query));
  });

  it("아무것도 없으면 견적 요청 탭·오래된 요청순·1페이지이고, 주소에 아무것도 남기지 않는다", () => {
    const filters = parse("");
    expect(filters).toMatchObject({ tab: "requested", orderBy: "CREATED_ASC", page: 1 });
    expect(toRequestListQuery(filters)).toBe("");
    expect(parse("tab=assigned").orderBy).toBe("OPEN_DATE_ASC");
  });

  it("이상한 탭·정렬·페이지, 시·도 없는 시·군·구는 없는 것으로 본다", () => {
    expect(parse("tab=all&order=PRICE&page=-2&sigungu=중구")).toEqual({
      tab: "requested",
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
  it("탭을 상태로 바꾸고 정렬은 늘 보낸다", () => {
    expect(toAdminSearchParams(parse("sido=서울&sigungu=중구"))).toEqual({
      status: "REQUESTED",
      keyword: undefined,
      regionSido: "서울",
      regionSigungu: "중구",
      orderBy: "CREATED_ASC",
      page: 1,
      size: 20,
    });
    expect(toAdminSearchParams(parse("tab=assigned"))).toMatchObject({
      status: "ASSIGNED",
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

describe("견적서 목록 주소 조건", () => {
  const parseQuoted = (query: string) => parseListFilters(new URLSearchParams(query), QUOTED_TABS);

  it("첫 탭은 견적 완료, 기본은 최근 견적순이고 주소에 남기지 않는다", () => {
    const filters = parseQuoted("");
    expect(filters).toMatchObject({ tab: "quoted", orderBy: "QUOTED_DESC", page: 1 });
    expect(parseQuoted("order=QUOTED_ASC").orderBy).toBe("QUOTED_ASC");
    expect(toListQuery(filters, QUOTED_TABS)).toBe("");
    expect(toAdminSearchParams(filters).status).toBe("QUOTED");
  });

  it("주문 완료·취소 탭을 읽고, 다른 화면의 탭은 없는 것으로 본다", () => {
    expect(toAdminSearchParams(parseQuoted("tab=ordered")).status).toBe("ORDERED");
    const canceled = parseQuoted("tab=canceled&page=2");
    expect(toAdminSearchParams(canceled).status).toBe("CANCELED");
    expect(toListQuery(canceled, QUOTED_TABS)).toBe("tab=canceled&page=2");
    expect(parseQuoted("tab=assigned").tab).toBe("quoted");
  });
});
