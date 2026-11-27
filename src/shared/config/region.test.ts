import { describe, expect, it } from "vitest";
import { normalizeRegion, REGIONS, sigunguListOf } from "./region";

describe("지역 목록", () => {
  it("시·도마다 시·군·구를 가나다순으로 준다", () => {
    const seoul = sigunguListOf("서울");
    expect(seoul?.[0]).toBe("강남구");
    expect(seoul).toContain("중구");
    expect(sigunguListOf("경기")).toContain("성남시 분당구");
  });

  it("시·군·구가 없는 세종은 빈 목록이고, 없는 시·도는 null 이다", () => {
    expect(sigunguListOf("세종특별자치시")).toEqual([]);
    expect(sigunguListOf("서울특별시")).toBeNull();
  });

  it("시·도와 시·도 안 시·군·구 이름이 겹치지 않는다", () => {
    expect(new Set(REGIONS.map((region) => region.sido)).size).toBe(REGIONS.length);
    for (const region of REGIONS) {
      expect(new Set(region.sigungu).size).toBe(region.sigungu.length);
    }
  });
});

describe("주소창 지역 정리", () => {
  it("목록에 있는 시·도·시·군·구는 그대로 둔다", () => {
    expect(normalizeRegion("경기", "광주시")).toEqual({ sido: "경기", sigungu: "광주시" });
    expect(normalizeRegion("서울", "")).toEqual({ sido: "서울", sigungu: "" });
  });

  it("시·도 없이 온 시·군·구, 다른 시·도의 시·군·구, 없는 시·도는 뺀다", () => {
    expect(normalizeRegion("", "중구")).toEqual({ sido: "", sigungu: "" });
    expect(normalizeRegion("서울", "광주시")).toEqual({ sido: "서울", sigungu: "" });
    expect(normalizeRegion("서울시", "중구")).toEqual({ sido: "", sigungu: "" });
  });
});
