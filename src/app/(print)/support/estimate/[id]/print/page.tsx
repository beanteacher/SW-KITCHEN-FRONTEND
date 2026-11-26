import { notFound } from "next/navigation";
import { EstimatePrint } from "@/features/estimate-detail";
import { FreshPage } from "@/shared/ui";

interface Props {
  params: Promise<{ id: string }>;
}

// 쇼핑몰 머리말·꼬리말 없이 종이만 보인다
export default async function EstimatePrintPage({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <EstimatePrint id={id} />
    </FreshPage>
  );
}
