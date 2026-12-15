import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderComplete } from "@/features/checkout";
import { FreshPage } from "@/shared/ui";

export default async function OrderCompleteRoute({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return (
    // 로그인 화면으로 보낼 때 지금 주소를 읽으므로 기다린다
    <Suspense>
      <FreshPage>
        <OrderComplete orderId={id} />
      </FreshPage>
    </Suspense>
  );
}
