import { afterEach, expect, it, vi } from "vitest";
import {
  folded,
  followGroup,
  groupLabel,
  shouldCloseOnBlur,
  menuGroups,
  overlay,
  readMenu,
  saveMenu,
  toggleGroup,
  togglePin,
} from "./adminMenu";

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([null, "{", '{"pinned":"true","saved":[]}', '{"pinned":true,"saved":[42]}'])(
  "저장값이 없거나 잘못되면 접는다 (%s)",
  (value) => {
    vi.stubGlobal("localStorage", { getItem: () => value });
    expect(readMenu()).toEqual(folded);
  },
);

it("저장소를 차단해도 읽고 쓰다가 중단되지 않는다", () => {
  const blocked = () => {
    throw new Error();
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
  expect(readMenu()).toEqual(folded);
  expect(() => saveMenu(folded)).not.toThrow();
});

it("겹쳐 열면 처음에는 큰 메뉴만 보이고 닫으면 펼친 목록을 비운다", () => {
  const shown = overlay(folded, true);
  expect(shown.overlay).toBe(true);
  expect(shown.open).toEqual([]);
  const expanded = toggleGroup(shown, "회원");
  expect(expanded.open).toEqual(["회원"]);
  expect(toggleGroup(expanded, "회원")).toEqual(shown);
  expect(overlay(expanded, false)).toEqual(folded);
  expect(toggleGroup(folded, "회원")).toEqual(shown);
});

it("고정하면 펼친 메뉴를 유지하고 마우스가 떠나도 접히지 않는다", () => {
  const pinned = togglePin(toggleGroup(overlay(folded, true), "제품"), "견적");
  expect(pinned.open).toEqual(["제품", "견적"]);
  expect(overlay(pinned, false)).toBe(pinned);
  expect(togglePin(pinned)).toMatchObject({ pinned: false, overlay: false, open: [] });
});

it("고정과 해제를 기억하고 화면을 옮기면 현재 메뉴도 펼친다", () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: storage.get.bind(storage),
    setItem: storage.set.bind(storage),
  });
  saveMenu(toggleGroup(togglePin(folded, "회원"), "제품"));
  const next = readMenu("주문");
  expect(next).toMatchObject({ pinned: true, open: ["회원", "제품", "주문"] });
  saveMenu(toggleGroup(next, "제품"));
  expect(readMenu("회원").open).toEqual(["회원", "주문"]);
  saveMenu(togglePin(readMenu()));
  expect(readMenu("주문")).toEqual({ ...folded, saved: ["회원", "주문"] });
});

it("주문의 두 대기 수를 표시 상한 적용 전에 합친다", () => {
  const groups = menuGroups("/admin/order-claim", false, { paid: 99, claims: 4 });
  expect(groups.find((g) => g.current)).toMatchObject({ title: "주문", total: 103 });
  expect(groups[0].total).toBe(0);
});

it.each([true, false])("견적 메뉴는 두 개이고 직원 계정은 관리자에게만 보인다 (%s)", (admin) => {
  const labels = menuGroups(undefined, admin, {}).flatMap((g) => g.links.map((link) => link.label));
  expect(
    menuGroups(undefined, admin, {})
      .find((g) => g.title === "견적")
      ?.links.map((link) => link.label),
  ).toEqual(["견적 요청", "견적"]);
  expect(labels.includes("직원 계정")).toBe(admin);
  expect(labels).toContain("회원 목록");
});

it("저장소가 막혀도 고정과 자동으로 펼친 묶음을 유지한다", () => {
  const getItem = vi.fn(() => {
    throw new Error();
  });
  vi.stubGlobal("localStorage", { getItem });
  const product = togglePin(readMenu(), "제품");
  const order = followGroup(product, "제품", "주문");
  expect(order).toMatchObject({ pinned: true, saved: ["제품", "주문"], open: ["제품", "주문"] });
  expect(getItem).toHaveBeenCalledTimes(1);
  const closed = toggleGroup(order, "주문");
  expect(followGroup(closed, "주문", "주문")).toBe(closed);
  expect(closed.saved).toEqual(["제품"]);
});

it("겹쳐 펼친 링크로 이동해도 열린 목록을 그대로 둔다", () => {
  const shown = toggleGroup(overlay(folded, true), "주문");
  expect(followGroup(shown, "제품", "주문")).toBe(shown);
});

it("빈 곳을 눌러 초점이 빠져도 마우스가 메뉴 위에 있으면 유지한다", () => {
  expect(shouldCloseOnBlur(true, false)).toBe(false);
  expect(shouldCloseOnBlur(false, true)).toBe(false);
  expect(shouldCloseOnBlur(false, false)).toBe(true);
});

it("접힌 묶음에만 대기 수를 읽는다", () => {
  expect(groupLabel("주문", false, 103)).toBe("주문 대기 103건");
  expect(groupLabel("주문", true, 103)).toBe("주문");
  expect(groupLabel("주문", false, 0)).toBe("주문");
});
