import { StoreFooter } from "@/widgets/store-footer";
import { StoreHeader } from "@/widgets/store-header";
import { StoreNotFound } from "@/widgets/store-not-found";

// 없는 주소. 고객이 관리 화면 주소로 들어와도 이 화면이다
export default function NotFound() {
  return (
    <>
      <StoreHeader />
      <main>
        <StoreNotFound />
      </main>
      <StoreFooter />
    </>
  );
}
