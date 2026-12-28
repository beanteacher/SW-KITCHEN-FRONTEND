// 회사·이용안내 왼쪽 메뉴. 비회원에게도 같다
export const GUIDE_MENU = [
  {
    label: "회사소개",
    href: "/about",
    sections: [
      { id: "work", label: "하는 일" },
      { id: "history", label: "연혁" },
      { id: "store", label: "매장 안내" },
      { id: "business", label: "사업자 정보" },
    ],
  },
  {
    label: "이용안내",
    href: "/guide",
    sections: [
      { id: "estimate", label: "견적" },
      { id: "payment", label: "결제" },
      { id: "delivery", label: "배송" },
      { id: "return", label: "청약철회·반품·교환" },
      { id: "as", label: "A/S 문의" },
    ],
  },
];

export const POLICY_MENU = [
  { label: "이용약관", href: "/terms" },
  { label: "개인정보 처리방침", href: "/privacy" },
];
