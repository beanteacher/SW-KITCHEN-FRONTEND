import { describe, expect, it } from "vitest";
import { formatKoreanAmount } from "./formatKoreanAmount";

describe("견적서 한글 금액", () => {
  it("만 단위로 끊어 읽는다", () => {
    expect(formatKoreanAmount(4_800_000)).toBe("일금 사백팔십만원整");
    expect(formatKoreanAmount(3_250_000)).toBe("일금 삼백이십오만원整");
  });

  it("빈 자리와 빈 만 단위는 건너뛰고, 고쳐 쓰지 못하게 일십·일백도 쓴다", () => {
    expect(formatKoreanAmount(100_000_500)).toBe("일금 일억오백원整");
    expect(formatKoreanAmount(10_010)).toBe("일금 일만일십원整");
    expect(formatKoreanAmount(1_000_000)).toBe("일금 일백만원整");
  });

  it("0원도 쓴다", () => {
    expect(formatKoreanAmount(0)).toBe("일금 영원整");
  });
});
