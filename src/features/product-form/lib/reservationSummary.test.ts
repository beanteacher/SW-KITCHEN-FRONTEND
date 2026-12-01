import { describe, expect, it } from "vitest";
import type { EstimateDto } from "@/entities/estimate";
import { reservationSummary } from "./reservationSummary";

const row = (quantity: number) => ({ quantity }) as EstimateDto.Reservation;

describe("잡아 둔 견적 패널 머리 설명", () => {
  it("견적 수와 잡아 둔 수량 합계, 재고를 줄이는 방법을 쓴다", () => {
    expect(reservationSummary([row(1), row(2)])).toBe(
      "이 옵션은 견적 2건에 3개가 잡혀 있습니다. 견적에서 이 품목을 빼거나 수량을 줄여 다시 견적 완료하면 재고를 줄일 수 있습니다.",
    );
  });

  it("잡아 둔 견적이 없으면 (그 사이 풀렸으면) 지금 재고를 줄일 수 있다고 쓴다", () => {
    expect(reservationSummary([])).toBe(
      "지금은 이 옵션을 잡아 둔 견적이 없습니다. 다시 저장해 주세요.",
    );
  });
});
