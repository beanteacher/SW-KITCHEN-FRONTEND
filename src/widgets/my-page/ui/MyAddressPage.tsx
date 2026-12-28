"use client";

import { DeliveryAddressManager } from "@/features/delivery-address-manage";
import { useMyInfo } from "@/features/my-page";

// 마이페이지 배송지 관리. 등록 창의 받는 사람·번호를 회원 정보로 채우려고 내 정보를 같이 읽는다
export default function MyAddressPage() {
  const { data: me } = useMyInfo();
  return <DeliveryAddressManager memberName={me?.name ?? ""} memberPhone={me?.phone ?? ""} />;
}
