import { describe, expect, it } from "vitest";
import {
  parseEstimateListFilters,
  toEstimateListQuery,
  toEstimateSearchParams,
} from "./estimateListFilters";

const parse = (query: string) => parseEstimateListFilters(new URLSearchParams(query), true);

describe("견적 주소 조건", () => {
  it.each([
    ["from=2026-02-31", undefined, undefined],
    ["to=2026-02-29", undefined, undefined],
    ["from=2026-02-31&to=2028-02-29", undefined, "2028-02-29"],
    ["from=2026-12-02&to=2026-12-01", undefined, undefined],
    ["from=2028-02-29&to=2028-02-29", "2028-02-29", "2028-02-29"],
    ["from=2028-02-29", "2028-02-29", undefined],
    ["to=2026-12-01", undefined, "2026-12-01"],
  ] as const)("주소 %s에서 유효한 기간만 서버에 보낸다", (query, from, to) => {
    const params = toEstimateSearchParams(parse(query));
    expect(params.from).toBe(from);
    expect(params.to).toBe(to);
  });

  it("아무것도 없으면 상태 모두·최근 요청순·1페이지이고, 주소에 아무것도 남기지 않는다", () => {
    const filters = parse("");
    expect(filters).toEqual({
      keyword: "",
      sido: "",
      sigungu: "",
      status: null,
      staffId: null,
      from: "",
      to: "",
      orderBy: "CREATED_DESC",
      page: 1,
    });
    expect(toEstimateListQuery(filters)).toBe("");
  });

  it("상태·담당자·요청 기간을 읽고 그대로 다시 쓴다", () => {
    const query =
      "keyword=김주방&sido=경기&status=ASSIGNED&staff=3&from=2026-11-01&to=2026-11-30&order=OPEN_DATE_ASC&page=2";
    const filters = parse(query);
    expect(filters).toMatchObject({
      status: "ASSIGNED",
      staffId: 3,
      from: "2026-11-01",
      to: "2026-11-30",
      orderBy: "OPEN_DATE_ASC",
      page: 2,
    });
    expect(new URLSearchParams(toEstimateListQuery(filters))).toEqual(new URLSearchParams(query));
  });

  it("관리자도 견적 요청 상태를 무시하고 담당자 조건은 유지한다", () => {
    const filters = parse("status=REQUESTED&staff=4");
    expect(filters.status).toBeNull();
    expect(toEstimateListQuery(filters)).toBe("staff=4");
    expect(toEstimateSearchParams(filters)).not.toHaveProperty("status");
  });

  it("이상한 상태·담당자·날짜는 없는 것으로 본다", () => {
    expect(parse("status=PAID,,QUOTED&staff=abc&from=2026-13-01&to=어제")).toMatchObject({
      status: null,
      staffId: null,
      from: "",
      to: "",
    });
    expect(parse("status=PAID").status).toBeNull();
  });
});

describe("견적 서버 조건", () => {
  it("고른 상태만 보내고 빈 조건은 보내지 않는다", () => {
    expect(toEstimateSearchParams(parse(""))).toEqual({
      orderBy: "CREATED_DESC",
      page: 1,
      size: 20,
    });
    expect(toEstimateSearchParams(parse("status=ASSIGNED&staff=3&from=2026-11-01"))).toEqual({
      status: "ASSIGNED",
      staffId: 3,
      from: "2026-11-01",
      orderBy: "CREATED_DESC",
      page: 1,
      size: 20,
    });
  });
});

it.each(["QUOTED_ASC", "QUOTED_DESC"])(
  "담당자는 주소의 담당자와 견적 요청을 버리고 기간과 정렬을 보낸다 (%s)",
  (orderBy) => {
    const filters = parseEstimateListFilters(
      new URLSearchParams(`staff=4&status=REQUESTED&from=2026-12-01&order=${orderBy}`),
      false,
    );
    expect(toEstimateListQuery(filters)).toBe(`from=2026-12-01&order=${orderBy}`);
    expect(toEstimateSearchParams(filters)).toEqual({
      from: "2026-12-01",
      orderBy,
      page: 1,
      size: 20,
    });
  },
);
