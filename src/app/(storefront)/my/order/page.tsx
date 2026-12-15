import { Suspense } from "react";
import { FreshPage } from "@/shared/ui";
import { MyOrderListPage } from "@/widgets/my-page";

export default function MyOrderListRoute() {
  return (
    // 페이지 번호(?page=)를 주소창에서 읽으므로 기다린다
    <Suspense>
      <FreshPage>
        <MyOrderListPage />
      </FreshPage>
    </Suspense>
  );
}
