import { describe, expect, it } from "vitest";
import { findActiveHref } from "./activeMenu";

const HREFS = [
  "/admin/product",
  "/admin/estimate/request",
  "/admin/estimate",
  "/admin/estimate/all",
  "/admin/order",
  "/admin/order-claim",
];

describe("고른 메뉴", () => {
  it("맞는 메뉴 중 가장 긴 주소를 고른다", () => {
    expect(findActiveHref("/admin/estimate/request", HREFS)).toBe("/admin/estimate/request");
    expect(findActiveHref("/admin/estimate", HREFS)).toBe("/admin/estimate");
    expect(findActiveHref("/admin/estimate/12", HREFS)).toBe("/admin/estimate");
    expect(findActiveHref("/admin/product/3/edit", HREFS)).toBe("/admin/product");
  });

  it("주문 상세는 주문 관리, 반품·교환 관리는 따로 고른다", () => {
    expect(findActiveHref("/admin/order/5", HREFS)).toBe("/admin/order");
    expect(findActiveHref("/admin/order-claim", HREFS)).toBe("/admin/order-claim");
  });

  it("이름 앞부분만 같은 주소나 맞는 메뉴가 없는 주소는 고르지 않는다", () => {
    expect(findActiveHref("/admin/products", HREFS)).toBeUndefined();
    expect(findActiveHref("/admin/member", HREFS)).toBeUndefined();
    expect(findActiveHref(undefined, HREFS)).toBeUndefined();
  });
});
