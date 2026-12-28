import { isValidElement, type ReactElement } from "react";
import { expect, it, vi } from "vitest";
import OrderSearchBox from "./OrderSearchBox";

const state: unknown[] = [];
let cursor = 0;
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => {
    const i = cursor++;
    if (!(i in state)) state[i] = initial;
    return [
      state[i],
      (value: unknown) => {
        state[i] = value;
      },
    ];
  },
}));

type Props = {
  children?: unknown;
  value?: string;
  onClick: () => void;
  onChange: (value: unknown) => void;
};
function fields(node: unknown): ReactElement<Props>[] {
  if (Array.isArray(node)) return node.flatMap(fields);
  return isValidElement<Props>(node) ? [node, ...fields(node.props.children)] : [];
}
it("검색 전 초기화도 검색어와 기간을 비운다", () => {
  const onReset = vi.fn();
  const draw = () => {
    cursor = 0;
    return fields(
      OrderSearchBox({ keyword: "", from: "", to: "", onReset, onSearch: vi.fn() }),
    ).map((e) => e.props);
  };
  const inputs = () => draw().filter((p) => p.onChange);
  inputs()[0].onChange({ target: { value: "주문" } });
  inputs()[1].onChange("2026-01-01");
  inputs()[2].onChange("2026-01-02");
  expect(inputs().map((p) => p.value)).toEqual(["주문", "2026-01-01", "2026-01-02"]);
  draw()
    .find((p) => p.children === "초기화")!
    .onClick();
  expect(inputs().map((p) => p.value)).toEqual(["", "", ""]);
  expect(onReset).toHaveBeenCalledOnce();
});
