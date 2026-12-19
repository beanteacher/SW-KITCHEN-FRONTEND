import { create } from "zustand";

interface Added {
  // 위 회색 줄 ("제조사 · 제품명", 주문 다시 담기는 "대표 품명 외 N건")
  title: string;
  imageUrl: string | null;
}

interface CartNoticeState {
  added: Added | null;
  // 담당자·관리자가 담으려 했다 (안내 창 "담기 불가")
  staffBlocked: boolean;
  closeStaffBlocked: () => void;
}

const NOTICE_MS = 3000;
let timer: ReturnType<typeof setTimeout> | undefined;

export const useCartNoticeStore = create<CartNoticeState>()((set) => ({
  added: null,
  staffBlocked: false,
  closeStaffBlocked: () => set({ staffBlocked: false }),
}));

// 담은 뒤 화면 오른쪽 위에 3초 동안 "{title} / 장바구니에 상품을 담았습니다."
export function showCartAdded(added: Added) {
  clearTimeout(timer);
  useCartNoticeStore.setState({ added });
  timer = setTimeout(() => useCartNoticeStore.setState({ added: null }), NOTICE_MS);
}

export function showCartStaffBlocked() {
  useCartNoticeStore.setState({ staffBlocked: true });
}
