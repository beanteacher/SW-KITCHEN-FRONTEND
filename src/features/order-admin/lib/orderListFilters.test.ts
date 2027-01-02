import { describe, expect, it } from "vitest";
import {
  orderItemsLabel,
  parseOrderListFilters,
  tabOfStatus,
  toOrderListQuery,
  toOrderSearchParams,
} from "./orderListFilters";

const parse = (query: string) => parseOrderListFilters(new URLSearchParams(query));

describe("주문 관리 주소 조건", () => {
  it.each([
    ["from=2026-02-31", undefined, undefined],
    ["to=2026-02-29", undefined, undefined],
    ["from=2026-02-31&to=2028-02-29", undefined, "2028-02-29"],
    ["from=2026-12-02&to=2026-12-01", undefined, undefined],
    ["from=2028-02-29&to=2028-02-29", "2028-02-29", "2028-02-29"],
    ["from=2028-02-29", "2028-02-29", undefined],
    ["to=2026-12-01", undefined, "2026-12-01"],
  ] as const)("주소 %s에서 유효한 기간만 서버에 보낸다", (query, from, to) => {
    const params = toOrderSearchParams({ ...parse(query), tab: "paid" });
    expect(params.from).toBe(from);
    expect(params.to).toBe(to);
  });

  it("처음 열면 결제 완료 탭 1페이지이고 주소에 아무것도 남기지 않는다", () => {
    const filters = parse("");
    expect(filters).toEqual({ tab: "paid", keyword: "", from: "", to: "", page: 1 });
    expect(toOrderListQuery(filters)).toBe("");
  });

  it("탭·검색어·기간·페이지를 주소에서 읽고 다시 쓴다", () => {
    const filters = parse("tab=shipping&keyword=%20김주방%20&from=2026-12-01&to=2026-12-08&page=3");
    expect(filters).toEqual({
      tab: "shipping",
      keyword: "김주방",
      from: "2026-12-01",
      to: "2026-12-08",
      page: 3,
    });
    expect(toOrderListQuery(filters)).toBe(
      "tab=shipping&keyword=%EA%B9%80%EC%A3%BC%EB%B0%A9&from=2026-12-01&to=2026-12-08&page=3",
    );
  });

  it("이상한 탭·날짜·페이지는 없는 것으로 본다", () => {
    expect(parse("tab=EXPIRED&from=2026-13-01&to=abc&page=-2")).toEqual({
      tab: "paid",
      keyword: "",
      from: "",
      to: "",
      page: 1,
    });
  });

  it("환불 대기 탭은 검색 조건을 주소에 남기지 않는다", () => {
    expect(
      toOrderListQuery({ tab: "refund", keyword: "김", from: "2026-12-01", to: "", page: 2 }),
    ).toBe("tab=refund&page=2");
  });

  it("서버에는 탭의 주문 상태와 빈 값을 뺀 조건을 보낸다", () => {
    expect(
      toOrderSearchParams({ tab: "deposit", keyword: "", from: "2026-12-01", to: "", page: 1 }),
    ).toEqual({
      status: "AWAITING_DEPOSIT",
      keyword: undefined,
      from: "2026-12-01",
      to: undefined,
      page: 1,
      size: 20,
    });
  });

  it("주문 상태로 돌아갈 탭을 고른다", () => {
    expect(tabOfStatus("READY")).toBe("ready");
    expect(tabOfStatus("CANCELED")).toBe("canceled");
    expect(tabOfStatus("PAYMENT_PENDING")).toBe("paid");
  });
});

describe("상품 칸", () => {
  it("장바구니 주문은 품목이 여럿이면 대표 품명 외 N건", () => {
    expect(
      orderItemsLabel({ representativeItemName: "간냉식 테이블 냉동고", itemCount: 2 }, null),
    ).toBe("간냉식 테이블 냉동고 외 1건");
    expect(orderItemsLabel({ representativeItemName: "제빙기", itemCount: 1 }, null)).toBe(
      "제빙기",
    );
  });

  it("견적 주문은 견적 이름", () => {
    expect(
      orderItemsLabel({ representativeItemName: "스텐 작업대", itemCount: 4 }, "고기굽는집"),
    ).toBe("고기굽는집 견적");
  });
});
