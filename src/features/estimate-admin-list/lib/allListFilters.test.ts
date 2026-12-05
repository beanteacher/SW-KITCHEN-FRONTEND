import { describe, expect, it } from "vitest";
import {
  ALL_STATUSES,
  parseAllListFilters,
  toAllListQuery,
  toAllSearchParams,
} from "./allListFilters";

const parse = (query: string) => parseAllListFilters(new URLSearchParams(query));

describe("전체 견적 주소 조건", () => {
  it("아무것도 없으면 상태 모두·최근 요청순·1페이지이고, 주소에 아무것도 남기지 않는다", () => {
    const filters = parse("");
    expect(filters).toEqual({
      keyword: "",
      sido: "",
      sigungu: "",
      statuses: ALL_STATUSES,
      staffId: null,
      from: "",
      to: "",
      orderBy: "CREATED_DESC",
      page: 1,
    });
    expect(toAllListQuery(filters)).toBe("");
  });

  it("상태·담당자·요청 기간을 읽고 그대로 다시 쓴다", () => {
    const query =
      "keyword=김주방&sido=경기&status=ASSIGNED,QUOTED&staff=3&from=2026-11-01&to=2026-11-30&order=OPEN_DATE_ASC&page=2";
    const filters = parse(query);
    expect(filters).toMatchObject({
      statuses: ["ASSIGNED", "QUOTED"],
      staffId: 3,
      from: "2026-11-01",
      to: "2026-11-30",
      orderBy: "OPEN_DATE_ASC",
      page: 2,
    });
    expect(new URLSearchParams(toAllListQuery(filters))).toEqual(new URLSearchParams(query));
  });

  it("이상한 상태·담당자·날짜는 없는 것으로 보고, 상태가 하나도 안 남으면 모두로 본다", () => {
    expect(parse("status=PAID,,QUOTED&staff=abc&from=2026-13-01&to=어제")).toMatchObject({
      statuses: ["QUOTED"],
      staffId: null,
      from: "",
      to: "",
    });
    expect(parse("status=PAID").statuses).toEqual(ALL_STATUSES);
  });
});

describe("전체 견적 서버 조건", () => {
  it("상태가 모두면 보내지 않고, 일부면 고른 것만 보낸다. 빈 조건은 보내지 않는다", () => {
    expect(toAllSearchParams(parse(""))).toEqual({ orderBy: "CREATED_DESC", page: 1, size: 20 });
    expect(toAllSearchParams(parse("status=QUOTED,ASSIGNED&staff=3&from=2026-11-01"))).toEqual({
      status: ["ASSIGNED", "QUOTED"],
      staffId: 3,
      from: "2026-11-01",
      orderBy: "CREATED_DESC",
      page: 1,
      size: 20,
    });
  });
});
