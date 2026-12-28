import { describe, expect, it } from "vitest";
import { orderStepStatuses, stepTimes } from "./orderSteps";

describe("주문 진행 단계", () => {
  it("카드는 결제 완료부터 세 단계", () => {
    expect(orderStepStatuses({ paymentMethod: "CARD", deliveryMethod: null, steps: [] })).toEqual([
      "PAID",
      "READY",
      "DELIVERED",
    ]);
  });

  it("계좌 입금 + 택배는 입금 대기와 배송 중이 끼어든다", () => {
    expect(
      orderStepStatuses({ paymentMethod: "VIRTUAL_ACCOUNT", deliveryMethod: "PARCEL", steps: [] }),
    ).toEqual(["AWAITING_DEPOSIT", "PAID", "READY", "SHIPPING", "DELIVERED"]);
  });

  it("단계마다 처음 그 상태가 된 일시를 붙인다", () => {
    const steps = [
      { status: "PAID" as const, createdAt: "2026-12-02T11:30:19" },
      { status: "READY" as const, createdAt: "2026-12-03T10:00:00" },
    ];
    expect(stepTimes({ steps }, ["PAID", "READY", "DELIVERED"])).toEqual([
      "2026-12-02T11:30:19",
      "2026-12-03T10:00:00",
      null,
    ]);
  });
});
