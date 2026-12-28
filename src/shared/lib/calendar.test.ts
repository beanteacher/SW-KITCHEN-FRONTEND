import { describe, expect, it } from "vitest";
import { addDays, addMonths, monthCells, toIsoDate } from "./calendar";

describe("달력 계산", () => {
  it("날짜를 YYYY-MM-DD 로 쓴다", () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("며칠 옮기면 달·해를 넘어간다", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-11-28", 7)).toBe("2026-12-05");
  });

  it("몇 달 옮기면 해를 넘어가고, 그 달에 없는 날은 마지막 날이 된다", () => {
    expect(addMonths("2026-12-23", 3)).toBe("2027-03-23");
    expect(addMonths("2026-11-30", 3)).toBe("2027-02-28");
    expect(addMonths("2027-11-30", 3)).toBe("2028-02-29");
  });

  it("한 달은 일요일부터 빈칸을 두고 그 달 날짜를 모두 담는다", () => {
    const december = monthCells(2026, 12);
    expect(december.blanks).toBe(2);
    expect(december.dates).toHaveLength(31);
    expect(monthCells(2028, 2).dates.at(-1)).toBe("2028-02-29");
  });
});
