import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FreshPage } from "@/shared/ui";
import { MyOrderDetailPage } from "@/widgets/my-page";

interface Props {
  params: Promise<{ id: string }>;
}

async function ById({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <MyOrderDetailPage id={id} />
    </FreshPage>
  );
}

export default function Page({ params }: Props) {
  return (
    // 주소의 id 를 읽는 부분만 열 때 그린다
    <Suspense>
      <ById params={params} />
    </Suspense>
  );
}
