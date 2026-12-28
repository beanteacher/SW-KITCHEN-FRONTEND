import { afterEach, describe, expect, it, vi } from "vitest";
import { newIdentityVerificationId, requestPayment } from "./portone";

describe("본인인증 건 번호", () => {
  it("KCP 가 받는 40자 이내 영문·숫자다", () => {
    expect(newIdentityVerificationId()).toMatch(/^[A-Za-z0-9]{1,40}$/);
  });

  it("누를 때마다 다르다", () => {
    expect(newIdentityVerificationId()).not.toBe(newIdentityVerificationId());
  });
});

describe("결제 창", () => {
  const products = [{ id: "7", name: "업소용 냉장고", amount: 900_000, quantity: 2 }];
  const request = {
    paymentId: "ord1",
    orderName: "업소용 냉장고",
    totalAmount: 1_800_000,
    payMethod: "VIRTUAL_ACCOUNT",
    customer: { name: "김주방", phone: "01012345678" },
    virtualAccountDueAt: "2026-12-23T23:59:59",
    products,
  } as const;
  const open = async (escrow: boolean) => {
    const sdk = vi.fn().mockResolvedValue({ paymentId: "ord1" });
    vi.stubGlobal("window", {
      PortOne: { requestPayment: sdk, requestIdentityVerification: vi.fn() },
    });
    expect(await requestPayment({ ...request, products: [...products], escrow })).toBe("done");
    return sdk.mock.calls[0][0];
  };

  afterEach(() => vi.unstubAllGlobals());

  it("구매안전서비스면 isEscrow 와 상품 목록을 넘긴다", async () => {
    expect(await open(true)).toMatchObject({ isEscrow: true, products });
  });

  it("쓰지 않으면 둘 다 넘기지 않는다", async () => {
    const options = await open(false);
    expect(options).not.toHaveProperty("isEscrow");
    expect(options).not.toHaveProperty("products");
  });
});
