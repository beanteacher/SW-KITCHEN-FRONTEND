import { Children, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import Pagination from "./Pagination";

// 칸(화살표·번호)들의 React 키
function cellKeys(page: number, totalPages: number) {
  const nav = Pagination({ page, totalPages, onPageChange: () => {} }) as ReactElement<{
    children: ReactNode;
  }>;
  return Children.toArray(nav.props.children)
    .filter((child): child is ReactElement => typeof child === "object" && child !== null)
    .map((child) => child.key);
}

describe("Pagination", () => {
  // 두 쪽뿐이면 [다음 페이지]·[마지막 페이지]가 같은 2쪽으로 간다. 그래도 칸의 키가 겹치면 안 된다
  it.each([1, 2])("두 쪽 중 %i쪽에서 칸 키가 겹치지 않는다", (page) => {
    const keys = cellKeys(page, 2);

    expect(new Set(keys).size).toBe(keys.length);
  });
});
