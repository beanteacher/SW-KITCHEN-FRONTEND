import { isValidElement, type ReactElement } from "react";
import { expect, it, vi } from "vitest";
import CartView from "./CartView";

type Props = {
  children?: unknown;
  "aria-label"?: string;
  disabled?: boolean;
  onClick: () => void;
  item?: object;
};
type Element = ReactElement<Props>;
function nodes(tree: unknown): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!isValidElement<Props>(tree)) return [];
  return [tree, ...nodes(tree.props.children)];
}
function child(element: Element) {
  const render = element.type as (props: Props) => Element;
  return render(element.props);
}
const buttons = (elements: Element[]) =>
  elements.filter((e) => e.type === "button").map((e) => e.props);
const button = (elements: Element[], name: string) =>
  buttons(elements).find((p) => p["aria-label"] === name || p.children === name)!;
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (value: unknown) => [value, vi.fn()],
}));
const change = { isPending: false, mutate: vi.fn() };
const remove = { isPending: false };
const item = {
  productOptionId: 1,
  manufacturer: "가",
  quantity: 2,
  maxQty: 4,
  purchasable: true,
  spec: "1*2*3",
  salePrice: 100,
  listPrice: 100,
};
vi.mock("@/entities/cart", async (original) => ({
  ...(await original<typeof import("@/entities/cart")>()),
  useCart: () => ({ data: { items: [item] } }),
  useChangeCartQty: () => change,
  useRemoveFromCart: () => remove,
}));

const cartView = () => nodes(CartView({ loggedIn: true }));
const cartRow = (view: Element[]) => nodes(child(view.find((e) => e.props.item === item)!));
it("초과 수량은 한 번에 한도까지 줄인다", () => {
  item.quantity = 9;
  button(cartRow(cartView()), "수량 빼기").onClick();
  expect(change.mutate).toHaveBeenCalledWith(
    { productOptionId: 1, quantity: 4 },
    expect.anything(),
  );
});
