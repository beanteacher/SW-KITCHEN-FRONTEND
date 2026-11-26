import { describe, expect, it } from "vitest";
import { splitPrintPages } from "./splitPrintPages";

const numbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);
const sizes = (count: number) => splitPrintPages(numbers(count)).map((page) => page.length);

describe("견적서 인쇄 장 나누기", () => {
  it("18개까지는 한 장이다", () => {
    expect(sizes(0)).toEqual([0]);
    expect(sizes(7)).toEqual([7]);
    expect(sizes(18)).toEqual([18]);
  });

  it("한 장에 꼬리까지 안 들어가면 한 줄을 다음 장으로 넘긴다", () => {
    expect(sizes(19)).toEqual([18, 1]);
    expect(sizes(22)).toEqual([21, 1]);
  });

  it("1장은 22줄, 둘째 장부터 31줄씩 채운다", () => {
    expect(sizes(30)).toEqual([22, 8]);
    expect(sizes(100)).toEqual([22, 31, 31, 16]);
  });

  it("품목을 빠뜨리거나 순서를 바꾸지 않는다", () => {
    expect(splitPrintPages(numbers(100)).flat()).toEqual(numbers(100));
  });
});
