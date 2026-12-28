import { Suspense } from "react";
import { MyAddressPage } from "@/widgets/my-page";
import { FreshPage } from "@/shared/ui";

export default function MyAddressRoute() {
  return (
    // 로그인 화면으로 보낼 때 지금 주소(쿼리 포함)를 읽으므로 기다린다
    <Suspense>
      <FreshPage>
        <MyAddressPage />
      </FreshPage>
    </Suspense>
  );
}
