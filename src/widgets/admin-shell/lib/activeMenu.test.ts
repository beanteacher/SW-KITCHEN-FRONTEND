import { describe, expect, it } from "vitest";
import { findActiveHref } from "./activeMenu";

const HREFS = [
  "/admin/product",
  "/admin/estimate/request",
  "/admin/estimate",
  "/admin/estimate/all",
];

describe("고른 메뉴", () => {
  it("맞는 메뉴 중 가장 긴 주소를 고른다", () => {
    expect(findActiveHref("/admin/estimate/request", HREFS)).toBe("/admin/estimate/request");
    expect(findActiveHref("/admin/estimate", HREFS)).toBe("/admin/estimate");
    expect(findActiveHref("/admin/estimate/12", HREFS)).toBe("/admin/estimate");
    expect(findActiveHref("/admin/product/3/edit", HREFS)).toBe("/admin/product");
  });

  it("이름 앞부분만 같은 주소나 맞는 메뉴가 없는 주소는 고르지 않는다", () => {
    expect(findActiveHref("/admin/products", HREFS)).toBeUndefined();
    expect(findActiveHref("/admin/member", HREFS)).toBeUndefined();
    expect(findActiveHref(undefined, HREFS)).toBeUndefined();
  });
});
