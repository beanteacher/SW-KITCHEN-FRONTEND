import { Suspense } from "react";
import { FreshPage } from "@/shared/ui";
import { CheckoutPage } from "@/widgets/checkout";

export default function CheckoutRoute() {
  return (
    // 주문할 품목(?optionIds=, ?estimate=)을 주소창에서 읽으므로 기다린다
    <Suspense>
      <FreshPage>
        <CheckoutPage />
      </FreshPage>
    </Suspense>
  );
}
