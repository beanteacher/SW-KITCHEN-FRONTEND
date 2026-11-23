import { notFound } from "next/navigation";
import { EstimateEditPage } from "@/widgets/estimate-request";
import { FreshPage } from "@/shared/ui";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EstimateEditRoute({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <EstimateEditPage id={id} />
    </FreshPage>
  );
}
