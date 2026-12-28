import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  closeCartAdded,
  setCartNoticeFocused,
  setCartNoticeHovered,
  showCartAdded,
  useCartNoticeStore,
} from "./cartNoticeStore";

const state = useCartNoticeStore.getState;
beforeEach(() => {
  vi.useFakeTimers();
  showCartAdded({ title: "작업대", imageUrl: null });
});
afterEach(() => {
  closeCartAdded();
  vi.useRealTimers();
});

function expectThreeSeconds() {
  vi.advanceTimersByTime(2999);
  expect(state().visible).toBe(true);
  vi.advanceTimersByTime(1);
  expect(state().visible).toBe(false);
}

it("3초 뒤 닫아도 전환 중 상품명이 남는다", () => {
  expectThreeSeconds();
  expect(state().added?.title).toBe("작업대");
});

it("마우스를 올려 두면 멈추고 벗어나면 다시 3초를 센다", () => {
  vi.advanceTimersByTime(2000);
  setCartNoticeHovered(true);
  vi.advanceTimersByTime(4000);
  expect(state().visible).toBe(true);
  setCartNoticeHovered(false);
  expectThreeSeconds();
});

it("마우스가 벗어나도 초점이 남으면 기다린다", () => {
  setCartNoticeHovered(true);
  setCartNoticeFocused(true);
  setCartNoticeHovered(false);
  vi.advanceTimersByTime(4000);
  expect(state().visible).toBe(true);
  setCartNoticeFocused(false);
  expectThreeSeconds();
});

it("연달아 담으면 마지막 상품부터 다시 센다", () => {
  vi.advanceTimersByTime(2500);
  showCartAdded({ title: "냉장고", imageUrl: null });
  expect(state().added?.title).toBe("냉장고");
  expectThreeSeconds();
});
