import { findActiveHref } from "./activeMenu";

interface MenuItem {
  href: string;
  label: string;
  // 관리자에게만 보인다 (실제로 막는 건 서버다)
  adminOnly?: boolean;
  // 옆에 빨간 동그라미로 개수를 붙인다
  countOf?: "requested" | "paid" | "claims" | "inquiries";
}

// 메뉴 묶음. 다른 기능을 만들면 묶음을 더한다
const MENU_GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: "제품",
    items: [
      { href: "/admin/product", label: "제품 관리" },
      { href: "/admin/category", label: "분류 관리" },
    ],
  },
  {
    title: "견적",
    items: [
      { href: "/admin/estimate/request", label: "견적 요청", countOf: "requested" },
      { href: "/admin/estimate", label: "견적서" },
      { href: "/admin/estimate/all", label: "전체 견적", adminOnly: true },
    ],
  },
  {
    title: "주문",
    items: [
      { href: "/admin/order", label: "주문 관리", countOf: "paid" },
      { href: "/admin/order-claim", label: "반품·교환 관리", countOf: "claims" },
    ],
  },
  {
    title: "고객센터",
    items: [
      { href: "/admin/inquiry", label: "문의 관리", countOf: "inquiries" },
      { href: "/admin/article", label: "공지·FAQ 관리" },
    ],
  },
  {
    title: "회원",
    items: [
      { href: "/admin/member", label: "회원 목록" },
      { href: "/admin/staff", label: "직원 계정", adminOnly: true },
    ],
  },
];

const ALL_HREFS = MENU_GROUPS.flatMap((group) => group.items.map((item) => item.href));

type Counts = Partial<Record<NonNullable<MenuItem["countOf"]>, number | undefined>>;

export function menuGroups(path: string | undefined, admin: boolean, counts: Counts) {
  const active = findActiveHref(path, ALL_HREFS);
  return MENU_GROUPS.map(({ title, items }) => {
    const links = items
      .filter((item) => admin || !item.adminOnly)
      .map((item) => ({
        ...item,
        active: item.href === active,
        count: item.countOf ? (counts[item.countOf] ?? 0) : 0,
      }));
    return {
      title,
      links,
      current: links.some((link) => link.active),
      total: links.reduce((sum, link) => sum + link.count, 0),
    };
  });
}

export interface MenuState {
  pinned: boolean;
  overlay: boolean;
  saved: string[];
  open: string[];
}

export const folded: MenuState = { pinned: false, overlay: false, saved: [], open: [] };
const key = "swk-admin-menu-state";

export function readMenu(current?: string): MenuState {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      typeof value?.pinned !== "boolean" ||
      !Array.isArray(value.saved) ||
      !value.saved.every((name: unknown) => MENU_GROUPS.some((group) => group.title === name))
    )
      return folded;
    const state = { ...folded, saved: value.saved };
    return value.pinned ? togglePin(state, current) : state;
  } catch {
    return folded;
  }
}

export function saveMenu({ pinned, saved }: MenuState) {
  try {
    localStorage.setItem(key, JSON.stringify({ pinned, saved }));
  } catch {
    // 저장할 수 없으면 관리 화면을 떠나기 전까지 유지한다
  }
}

export function overlay(state: MenuState, show: boolean) {
  if (state.pinned || state.overlay === show) return state;
  return { ...state, overlay: show, open: [] };
}

export function togglePin(state: MenuState, current?: string): MenuState {
  if (state.pinned) return { ...folded, saved: state.saved };
  const saved = [...new Set([...state.saved, ...state.open])];
  return followGroup({ pinned: true, overlay: false, saved, open: saved }, undefined, current);
}

// 같은 묶음 안에서 이동하면 직원이 직접 접은 상태를 유지한다
export function followGroup(state: MenuState, previous?: string, current?: string) {
  if (!state.pinned || !current || previous === current || state.open.includes(current))
    return state;
  return toggleGroup(state, current);
}

export function groupLabel(title: string, expanded: boolean, total: number) {
  return !expanded && total > 0 ? `${title} 대기 ${total}건` : title;
}

export function shouldCloseOnBlur(hovered: boolean, focusInside: boolean) {
  return !hovered && !focusInside;
}

export function toggleGroup(state: MenuState, title: string) {
  if (!state.pinned && !state.overlay) return overlay(state, true);
  const open = state.open.includes(title)
    ? state.open.filter((name) => name !== title)
    : [...state.open, title];
  return { ...state, open, saved: state.pinned ? open : state.saved };
}
