import { describe, expect, it } from "vitest";
import type { EstimateDto } from "@/entities/estimate";
import { reservationSummary } from "./reservationSummary";

const row = (quantity: number) => ({ quantity }) as EstimateDto.Reservation;
const ESTIMATES =
  "이 옵션은 견적 2건에 3개가 잡혀 있습니다. 견적에서 이 품목을 빼거나 수량을 줄여 다시 견적 완료하면 재고를 줄일 수 있습니다.";
const PENDING =
  "결제 대기 주문이 4개를 잡고 있습니다 (카드는 10분, 계좌 입금은 그날 자정에 풀립니다)";

describe("잡아 둔 견적 패널 머리 설명", () => {
  it("견적 수와 잡아 둔 수량 합계, 재고를 줄이는 방법을 쓴다", () => {
    expect(reservationSummary({ estimates: [row(1), row(2)], pendingOrderQty: 0 })).toBe(ESTIMATES);
  });

  it("결제 대기 주문도 잡고 있으면 그 줄을 뒤에 더한다", () => {
    expect(reservationSummary({ estimates: [row(1), row(2)], pendingOrderQty: 4 })).toBe(
      `${ESTIMATES} ${PENDING}`,
    );
  });

  it("견적 없이 결제 대기 주문만 잡고 있으면 그 줄만 쓴다", () => {
    expect(reservationSummary({ estimates: [], pendingOrderQty: 4 })).toBe(PENDING);
  });

  it("아무것도 잡고 있지 않으면 (그 사이 풀렸으면) 다시 저장하라고 쓴다", () => {
    expect(reservationSummary({ estimates: [], pendingOrderQty: 0 })).toBe(
      "지금은 이 옵션을 잡아 둔 견적이 없습니다. 다시 저장해 주세요.",
    );
  });
});
