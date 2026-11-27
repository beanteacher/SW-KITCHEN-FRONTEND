import { describe, expect, it } from "vitest";
import { estimateName } from "./estimateName";

describe("견적 이름", () => {
  it("가게 이름이 있으면 가게 이름이다", () => {
    expect(estimateName("한끼식당 광주점", "김주방")).toBe("한끼식당 광주점");
  });

  it("가게 이름이 없거나 비어 있으면 고객 이름에 님을 붙인다", () => {
    expect(estimateName(null, "이식당")).toBe("이식당 님");
    expect(estimateName("  ", "이식당")).toBe("이식당 님");
  });
});
