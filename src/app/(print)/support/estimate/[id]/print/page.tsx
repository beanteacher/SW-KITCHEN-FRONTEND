import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EstimatePrint } from "@/features/estimate-detail";
import { FreshPage } from "@/shared/ui";

interface Props {
  params: Promise<{ id: string }>;
}

async function EstimatePrintPageById({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <EstimatePrint id={id} />
    </FreshPage>
  );
}

// 쇼핑몰 머리말·꼬리말 없이 종이만 보인다
export default function EstimatePrintPage({ params }: Props) {
  return (
    // 주소의 id 를 읽는 부분만 열 때 그린다
    <Suspense>
      <EstimatePrintPageById params={params} />
    </Suspense>
  );
}
