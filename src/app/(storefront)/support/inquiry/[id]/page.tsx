import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InquiryDetail } from "@/features/my-inquiry";
import { FreshPage } from "@/shared/ui";

interface Props {
  params: Promise<{ id: string }>;
}

async function InquiryDetailById({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  return (
    <FreshPage>
      <InquiryDetail id={id} board="PERSONAL" />
    </FreshPage>
  );
}

export default function InquiryDetailPage({ params }: Props) {
  return (
    // 주소의 id 를 읽는 부분만 열 때 그린다
    <Suspense>
      <InquiryDetailById params={params} />
    </Suspense>
  );
}
