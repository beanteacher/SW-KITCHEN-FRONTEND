import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EstimateEditPage } from "@/widgets/estimate-request";
import { FreshPage } from "@/shared/ui";

interface Props {
  params: Promise<{ id: string }>;
}

async function EstimateEditRouteById({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <EstimateEditPage id={id} />
    </FreshPage>
  );
}

export default function EstimateEditRoute({ params }: Props) {
  return (
    // 주소의 id 를 읽는 부분만 열 때 그린다
    <Suspense>
      <EstimateEditRouteById params={params} />
    </Suspense>
  );
}
