"use client";

import type { InquiryDto } from "@/entities/inquiry";
import { InquiryForm } from "@/features/my-inquiry";
import { useMyInfo } from "@/features/my-page";
import { useRedirectWhenNotCustomer } from "@/shared/lib";
import { ErrorView, StatusView } from "@/shared/ui";

interface Props {
  board: InquiryDto.Board;
}

// 문의 작성. 로그인하지 않았으면 로그인 화면에 갔다 돌아온다 (다 쓴 뒤에 막히지 않게 먼저 확인한다)
export default function InquiryWritePage({ board }: Props) {
  const { error, isPending, refetch } = useMyInfo();
  const redirecting = useRedirectWhenNotCustomer(error);

  if (isPending || redirecting) return <StatusView message="불러오는 중…" />;
  if (error) return <ErrorView message="정보를 불러오지 못했습니다." onRetry={() => refetch()} />;
  return <InquiryForm board={board} />;
}
