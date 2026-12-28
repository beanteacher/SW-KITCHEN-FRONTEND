import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderComplete } from "@/features/checkout";
import { FreshPage } from "@/shared/ui";

interface Props {
  params: Promise<{ id: string }>;
}

async function OrderCompleteById({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <OrderComplete orderId={id} />
    </FreshPage>
  );
}

export default function OrderCompletePage({ params }: Props) {
  return (
    // 주소의 id 를 읽는 부분만 열 때 그린다
    <Suspense>
      <OrderCompleteById params={params} />
    </Suspense>
  );
}
