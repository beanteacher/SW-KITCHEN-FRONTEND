import { redirect } from "next/navigation";

// 바로 다른 화면으로 보내는 화면이라 미리 그려 둘 것이 없다. Next 의 개발 중 검사(instant)에서 뺀다
export const instant = false;

// 첫 화면은 아직 없어서 신제품 목록으로 보낸다
export default function HomePage() {
  redirect("/product/new");
}
