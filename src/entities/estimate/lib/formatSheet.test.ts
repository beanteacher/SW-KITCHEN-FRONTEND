import { describe, expect, it } from "vitest";
import {
  formatArea,
  formatFileSize,
  formatFloor,
  formatRegion,
  formatSheetDate,
  isPdf,
} from "./formatSheet";

describe("요청서 값 표시", () => {
  it("층은 지하·지상을 붙인다", () => {
    expect(formatFloor("B2")).toBe("지하 2층");
    expect(formatFloor("12")).toBe("지상 12층");
  });

  it("평수는 소수가 있을 때만 소수를 보인다", () => {
    expect(formatArea(6)).toBe("6평");
    expect(formatArea(6.5)).toBe("6.5평");
  });

  it("시·군·구가 없으면 시·도만 보인다", () => {
    expect(formatRegion("경기", "광주시")).toBe("경기 광주시");
    expect(formatRegion("세종특별자치시", null)).toBe("세종특별자치시");
  });

  it("파일 크기는 1MB 미만이면 KB, 이상이면 MB", () => {
    expect(formatFileSize(1536)).toBe("1.5KB");
    expect(formatFileSize(2_097_152)).toBe("2.0MB");
  });

  it("PDF 는 이름 끝으로 고른다", () => {
    expect(isPdf("평면도.PDF")).toBe(true);
    expect(isPdf("주방 사진.jpg")).toBe(false);
  });

  it("견적서 날짜는 한국 시각으로 년·월·일", () => {
    expect(formatSheetDate("2026-11-24T18:00:00+09:00")).toBe("2026년 11월 24일");
    expect(formatSheetDate("2026-12-10")).toBe("2026년 12월 10일");
  });
});
