import { describe, expect, it } from "vitest";
import { formatSpec } from "./formatSpec";

describe("관리 화면 규격", () => {
  it("가로*깊이*높이를 쉼표 없이 이어 붙인다 (견적서 규격과 같은 모양)", () => {
    expect(formatSpec({ widthMm: 1260, depthMm: 800, heightMm: 1900 })).toBe("1260*800*1900");
  });

  it("값이 하나라도 비어 있으면 빈 글자를 준다", () => {
    expect(formatSpec({ widthMm: 1200, depthMm: 600 })).toBe("");
  });
});
