import { create } from "zustand";

interface Added {
  // 아래 회색 줄 ("제조사 · 제품명", 주문 다시 담기는 "대표 품명 외 N건")
  title: string;
  imageUrl: string | null;
}

interface CartNoticeState {
  added: Added | null;
  visible: boolean;
  sequence: number;
  // 담당자·관리자가 담으려 했다 (안내 창 "담기 불가")
  staffBlocked: boolean;
  closeStaffBlocked: () => void;
}

const NOTICE_MS = 3000;
let timer: ReturnType<typeof setTimeout> | undefined;

export const useCartNoticeStore = create<CartNoticeState>()((set) => ({
  added: null,
  visible: false,
  sequence: 0,
  staffBlocked: false,
  closeStaffBlocked: () => set({ staffBlocked: false }),
}));

let hovered = false;
let focused = false;

export function closeCartAdded() {
  clearTimeout(timer);
  hovered = focused = false;
  // 퇴장 전환 중에도 마지막 상품을 보여 준다.
  useCartNoticeStore.setState({ visible: false });
}

function restartTimer() {
  clearTimeout(timer);
  if (!hovered && !focused && useCartNoticeStore.getState().visible) {
    timer = setTimeout(closeCartAdded, NOTICE_MS);
  }
}

export function setCartNoticeHovered(value: boolean) {
  hovered = value;
  restartTimer();
}

export function setCartNoticeFocused(value: boolean) {
  focused = value;
  restartTimer();
}

export function showCartAdded(added: Added) {
  useCartNoticeStore.setState(({ sequence }) => ({ added, visible: true, sequence: sequence + 1 }));
  restartTimer();
}

export function showCartStaffBlocked() {
  useCartNoticeStore.setState({ staffBlocked: true });
}
