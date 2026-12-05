import { describe, expect, it } from "vitest";
import { withEuro } from "./withEuro";

describe("이름 뒤 '으로/로'", () => {
  it("받침이 있으면 '으로', 없거나 ㄹ 받침이면 '로'", () => {
    expect(withEuro("오담당")).toBe("오담당으로");
    expect(withEuro("관리자")).toBe("관리자로");
    expect(withEuro("김철")).toBe("김철로");
  });

  it("한글로 끝나지 않으면 '(으)로'", () => {
    expect(withEuro("admin")).toBe("admin(으)로");
  });
});
