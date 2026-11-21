import { notFound } from "next/navigation";
import { EstimateDetail } from "@/features/estimate-detail";
import { FreshPage } from "@/shared/ui";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EstimateDetailPage({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <EstimateDetail id={id} />
    </FreshPage>
  );
}
