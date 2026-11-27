import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EstimateDetail } from "@/features/estimate-detail";
import { FreshPage } from "@/shared/ui";

interface Props {
  params: Promise<{ id: string }>;
}

async function EstimateDetailPageById({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <EstimateDetail id={id} />
    </FreshPage>
  );
}

export default function EstimateDetailPage({ params }: Props) {
  return (
    // 주소의 id 를 읽는 부분만 열 때 그린다
    <Suspense>
      <EstimateDetailPageById params={params} />
    </Suspense>
  );
}
