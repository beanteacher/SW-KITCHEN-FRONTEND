import { StoreNotFound } from "@/widgets/store-not-found";

// 쇼핑몰 화면 안에서 찾는 글·주문이 없을 때. 머리글·바닥글은 쇼핑몰 틀에 이미 있다
export default function StorefrontNotFound() {
  return <StoreNotFound />;
}
