import { expect, it, vi } from "vitest";
import { createLeaveHistory } from "./leaveHistory";

function setup(direct = false) {
  const entries: unknown[] = direct ? [] : [{ previous: true }];
  const next = { __NA: true, tree: { id: 7 } };
  let index = entries.push(next) - 1;
  const events = new EventTarget();
  const location = { href: "https://store.test/form", pathname: "/form", replace: vi.fn() };
  const history = {
    get state() {
      return entries[index];
    },
    get length() {
      return entries.length;
    },
    pushState(value: unknown) {
      entries.splice(++index, entries.length, value);
    },
    back() {
      queueMicrotask(() => {
        if (index === 0) return;
        index--;
        events.dispatchEvent(new Event("popstate"));
      });
    },
  };
  const ask = vi.fn();
  const guard = createLeaveHistory(
    {
      history,
      location,
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
    },
    ask,
  );
  return { guard, history, location, ask, next };
}

it("뒤로 가기를 취소한 뒤 다시 물으며 나가면 원래 이전 기록으로 간다", async () => {
  const { guard, history, ask, next } = setup();
  guard.start();
  expect(history.state).toMatchObject(next);
  history.back();
  await Promise.resolve();
  expect(ask).toHaveBeenCalledTimes(1);
  history.back();
  await Promise.resolve();
  expect(ask).toHaveBeenCalledTimes(2);
  expect(history.length).toBe(3);
  await guard.back();
  expect(history.state).toEqual({ previous: true });
  expect(ask).toHaveBeenCalledTimes(2);
});

it("직접 들어온 화면에서 나가면 쇼핑몰로 간다", async () => {
  const { guard, history, location } = setup(true);
  guard.start();
  history.back();
  await Promise.resolve();
  await guard.back();
  expect(location.replace).toHaveBeenCalledWith("/product/new");
});

it("개발 모드 재실행과 반복 입력 후에도 숨은 화면은 뒤로 가기를 막지 않는다", async () => {
  const { guard, history, ask, next } = setup();
  guard.start()();
  const stop = guard.start();
  await Promise.resolve();
  expect(history.length).toBe(3);
  stop();
  await Promise.resolve();
  await Promise.resolve();
  expect(history.state).toEqual(next);
  guard.start();
  expect(history.length).toBe(3);
  const clearing = guard.clear();
  guard.start();
  await clearing;
  expect(history.length).toBe(3);
  await guard.clear();
  history.back();
  await Promise.resolve();
  expect(history.state).toEqual({ previous: true });
  expect(ask).not.toHaveBeenCalled();
});

it("저장과 링크 이동 전에 기록을 한 번만 빼고 등록 뒤 바뀐 주소에서도 막는다", async () => {
  const { guard, history, location, ask, next } = setup();
  guard.start();
  await Promise.all([guard.clear(), guard.clear()]);
  expect(history.state).toEqual(next);
  location.href += "/edit";
  guard.start();
  history.back();
  await Promise.resolve();
  expect(ask).toHaveBeenCalledOnce();
  await guard.clear();
  history.pushState({ list: true });
  history.back();
  await Promise.resolve();
  expect(history.state).toEqual(next);
  history.back();
  await Promise.resolve();
  expect(history.state).toEqual({ previous: true });
});
