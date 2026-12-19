"use client";

import { useMe } from "@/features/auth";
import { CartView } from "@/features/cart";

// 장바구니 + 로그인 여부 (비회원 [구매하기]는 로그인 화면으로)
export default function CartPage() {
  const { data: me, isPending } = useMe();
  return <CartView loggedIn={isPending ? null : Boolean(me)} />;
}
