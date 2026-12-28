import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import HeaderCartLink from "./HeaderCartLink";

const { me, cart } = vi.hoisted(() => ({ me: vi.fn(), cart: vi.fn() }));
vi.mock("@/features/auth", () => ({ useMe: me }));
vi.mock("@/entities/cart", () => ({ useCart: cart }));

function render(count: number) {
  cart.mockReturnValue({ isSuccess: true, data: { items: Array(count).fill({ quantity: 5 }) } });
  return renderToStaticMarkup(createElement(HeaderCartLink, { pathname: "/" }));
}

it("고객의 상품 줄 수가 0이면 숨기고 99를 넘으면 99+로 줄인다", () => {
  me.mockReturnValue({ data: { role: "CUSTOMER" } });
  expect(render(0)).not.toContain("<span");
  expect(render(3)).toContain('aria-label="장바구니 3개"');
  expect(render(100)).toContain(">99+</span>");
  expect(cart).toHaveBeenLastCalledWith(true);
});

it.each(["STAFF", "ADMIN"])("%s는 조회와 링크를 모두 막는다", (role) => {
  me.mockReturnValue({ data: { role } });
  expect(render(3)).toBe("");
  expect(cart).toHaveBeenLastCalledWith(false);
});

it("로그인 확인 중과 서버 오류에는 캐시를 숨기고 비회원이면 조회한다", () => {
  me.mockReturnValue({ isPending: true });
  expect(render(3)).not.toContain("<span");
  expect(cart).toHaveBeenLastCalledWith(false);
  me.mockReturnValue({ error: new ApiError(500, "", "") });
  expect(render(3)).not.toContain("<span");
  expect(cart).toHaveBeenLastCalledWith(false);
  me.mockReturnValue({ error: new ApiError(401, "", "") });
  expect(render(3)).toContain(">3</span>");
  expect(cart).toHaveBeenLastCalledWith(true);
});

it("조회가 끝나지 않았거나 실패하면 이전 개수를 숨긴다", () => {
  me.mockReturnValue({ data: { role: "CUSTOMER" } });
  cart.mockReturnValue({ isSuccess: false, data: { items: [{}] } });
  const html = renderToStaticMarkup(createElement(HeaderCartLink, { pathname: "/" }));
  expect(html).not.toContain("<span");
  expect(html).not.toContain("장바구니 1개");
});
